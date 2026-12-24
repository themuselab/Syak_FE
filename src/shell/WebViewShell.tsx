import { SearchAd } from './SearchAd';
import { createResumeProbe } from './resumeProbe';
import Constants from 'expo-constants';
import * as Notifications from 'expo-notifications';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Modal, AppState, BackHandler, Image, Linking, NativeModules, Platform, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewMessageEvent } from 'react-native-webview';
import type { ShouldStartLoadRequest } from 'react-native-webview/lib/WebViewTypes';

import {
  SocialAuthCancelledError,
  SocialAuthNotReadyError,
  SocialAuthTimeoutError,
  getSocialToken,
} from '@/shared/domain/auth/socialAuth';

import {
  getCurrentCoords,
  getLocationPermission,
  requestLocationPermission,
} from '@/shared/lib/location';
import { getPushPermission, togglePushPermission } from '@/shared/lib/pushPermission';
import { colors } from '@/shared/theme/colors';

import type { ShellEnvelope, ShellInfo, ShellMessage, ShellRequest } from './bridge.types';
import { getPushTokenForShell, pathFromNotificationData } from './nativePush';

// 네이티브 셸 — 화면은 전부 웹(Vercel)이 그리고, 앱은 웹이 못 하는 것만 맡는다:
// 소셜 로그인 SDK, OS 권한(위치·푸시), 푸시 토큰·알림 탭, 바깥 앱 열기. docs/webview-migration.md
//
// 웹 번들에는 이 파일 대신 WebViewShell.web.tsx가 들어간다(react-native-webview는 네이티브 모듈).

type Props = { url: string };

// 홈 피드 광고용 네이티브 모듈(iOS 전용, plugins/syak-adfit). 없으면 웹이 안내 카드를 유지한다.
const adFitWeb: { prepare(origin: string): Promise<boolean> } | undefined =
  Platform.OS === 'ios' ? (NativeModules.SyakAdFitWeb ?? undefined) : undefined;

// 뒤로가기를 웹에 넘긴 뒤 응답을 기다리는 시간. 넘으면 웹이 못 받은 것으로 보고 셸이 직접 처리한다.
const BACK_REPLY_TIMEOUT_MS = 800;

// 소셜 로그인 에러 → 웹에 넘길 종류. 웹이 원래 에러 클래스로 되돌려 같은 안내 문구를 띄운다.
function socialErrorKind(e: unknown) {
  if (e instanceof SocialAuthCancelledError) return 'cancelled' as const;
  if (e instanceof SocialAuthTimeoutError) return 'timeout' as const;
  if (e instanceof SocialAuthNotReadyError) return 'not_ready' as const;
  return 'failed' as const;
}

// 웹의 요청을 네이티브 기능으로 처리한다.
async function handle(request: ShellRequest, origin: string): Promise<unknown> {
  switch (request.type) {
    case 'socialLogin':
      return getSocialToken(request.provider);
    case 'getLocationPermission':
      return getLocationPermission();
    case 'requestLocationPermission':
      return requestLocationPermission();
    case 'getCurrentCoords':
      return getCurrentCoords(request.fresh);
    case 'getPushPermission':
      return getPushPermission();
    case 'togglePushPermission':
      return togglePushPermission(request.next);
    case 'getPushToken':
      return getPushTokenForShell();
    case 'openSettings':
      await Linking.openSettings().catch(() => {});
      return null;
    case 'prepareFeedAds':
      return (await adFitWeb?.prepare(origin)) ?? false;
    case 'openExternal':
      await Linking.openURL(request.url).catch(() => {});
      return null;
    case 'backHandled':
      return null; // 종료 여부는 컴포넌트(onMessage)가 처리한다 — 대기 중인 뒤로가기와 짝을 맞춰야 해서
  }
}

export function WebViewShell({ url }: Props) {
  const insets = useSafeAreaInsets();
  const webRef = useRef<WebView>(null);
  const canGoBackRef = useRef(false);
  const [searchAd, setSearchAd] = useState(false);
  const [firstLoaded, setFirstLoaded] = useState(false);
  const [failed, setFailed] = useState(false);
  const [webKey, setWebKey] = useState(0);
  const loadingDocument = useRef(true);
  const recoveryCount = useRef(0);
  const lastRecovery = useRef(0);
  const currentUrl = useRef(url);
  const socialLoginPending = useRef(false);
  const reload = useCallback(() => {
    loadingDocument.current = true;
    setFailed(false);
    setFirstLoaded(false);
    setStartUrl(currentUrl.current);
    setWebKey(k => k + 1);
  }, []);
  const recover = useCallback(() => {
    if (AppState.currentState !== 'active') return;
    // 연달아 죽을 때만 실패 화면으로 간다. 오래 켜 둔 앱이 가끔 정리되는 것은 매번 되살린다.
    if (Date.now() - lastRecovery.current > 60000) recoveryCount.current = 0;
    lastRecovery.current = Date.now();
    if (recoveryCount.current++ < 2) reload();
    else setFailed(true);
  }, [reload]);
  // 처음 열 주소. 종료 상태에서 알림을 눌러 켜졌다면 그 샵 화면으로 바로 연다.
  const [startUrl, setStartUrl] = useState<string | null>(null);
  // React Native의 URL 구현은 origin을 지원하지 않아(호출 시 예외) 정규식으로 뽑는다.
  const origin = url.match(/^https?:\/\/[^/]+/)?.[0] ?? url;

  useEffect(() => {
    let alive = true;
    let settled = false;
    const finish = (value: string) => {
      if (!alive || settled) return;
      settled = true;
      setStartUrl(value);
    };
    const timeout = setTimeout(() => finish(url), 1000);
    Notifications.getLastNotificationResponseAsync()
      .then((r) => {
        const path = r ? pathFromNotificationData(r.notification.request.content.data) : null;
        finish(path ? `${origin}${path}` : url);
      })
      .catch(() => finish(url));
    return () => {
      alive = false;
      clearTimeout(timeout);
    };
  }, [url, origin]);

  // A suspended WebView may have lost its renderer. Only reload when a live JS probe fails.
  const probe = useMemo(() => createResumeProbe(
    () => firstLoaded && !failed && !loadingDocument.current && !socialLoginPending.current ? webRef.current : null,
    recover,
    () => AppState.currentState === 'active',
  ), [firstLoaded, failed, recover]);
  useEffect(() => {
    const subscription = AppState.addEventListener('change', probe.change);
    return () => {
      subscription.remove();
      probe.cancel();
    };
  }, [probe]);

  useEffect(() => {
    if (firstLoaded || failed) return;
    // Suspended apps cannot load a page; do not turn background time into a load failure.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = (state: string) => {
      if (timer) clearTimeout(timer);
      if (state === 'active') timer = setTimeout(() => setFailed(true), 25000);
    };
    arm(AppState.currentState);
    const subscription = AppState.addEventListener('change', arm);
    return () => {
      if (timer) clearTimeout(timer);
      subscription.remove();
    };
  }, [firstLoaded, failed, webKey]);

  const send = useCallback((msg: ShellMessage) => {
    webRef.current?.injectJavaScript(
      `window.__syakBridge && window.__syakBridge.receive(${JSON.stringify(msg)}); true;`,
    );
  }, []);

  // 검색 광고가 상단 영역을 차지하는지 웹에 알린다(차지하면 웹은 상태바 여백을 뺀다).
  const onSearchAdVisible = useCallback(
    (visible: boolean) => send({ kind: 'event', event: 'searchAd', visible }),
    [send],
  );

  // 앱이 켜진 상태의 알림: 누르면 해당 화면으로, 도착하면 웹이 알림 목록을 새로고침.
  useEffect(() => {
    const tap = Notifications.addNotificationResponseReceivedListener((r) => {
      const path = pathFromNotificationData(r.notification.request.content.data);
      if (path) send({ kind: 'event', event: 'navigate', path });
    });
    const recv = Notifications.addNotificationReceivedListener(() =>
      send({ kind: 'event', event: 'pushReceived' }),
    );
    return () => {
      tap.remove();
      recv.remove();
    };
  }, [send]);

  // 안드로이드 뒤로가기: 웹에 넘겨 웹이 정한다(열린 모달·시트 닫기 → 화면 뒤로 → 첫 화면이면 종료).
  // 모달·시트는 웹뷰 히스토리가 아니라서, 히스토리만 보면 모달이 떠 있는데 앱이 꺼졌다.
  // 웹이 안 떴거나(로딩·옛 웹) 응답이 없으면 잠시 뒤 예전 동작(웹뷰 뒤로/종료)으로 — 버튼이 먹통이 되지 않게.
  const readyRef = useRef(false);
  readyRef.current = firstLoaded && !failed;
  const pendingBack = useRef(new Map<string, ReturnType<typeof setTimeout>>());
  useEffect(() => {
    const fallback = () => {
      if (canGoBackRef.current && webRef.current) webRef.current.goBack();
      else BackHandler.exitApp();
    };
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!readyRef.current) {
        // 실패 화면엔 웹뷰가 없어(webRef null) goBack이 먹지 않는다 → 종료(기본 동작)
        if (!canGoBackRef.current || !webRef.current) return false;
        webRef.current.goBack();
        return true;
      }
      const id = `back-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      const timer = setTimeout(() => {
        pendingBack.current.delete(id);
        fallback();
      }, BACK_REPLY_TIMEOUT_MS);
      pendingBack.current.set(id, timer);
      send({ kind: 'event', event: 'hardwareBack', id });
      return true;
    });
    const pending = pendingBack.current;
    return () => {
      sub.remove();
      pending.forEach(clearTimeout);
      pending.clear();
    };
  }, [send]);

  // 웹의 뒤로가기 처리 결과. 이미 시간 초과로 대체 동작을 했으면(맵에 없음) 무시 — 두 번 처리 방지.
  const onBackHandled = useCallback((id: string, exit: boolean) => {
    const timer = pendingBack.current.get(id);
    if (timer === undefined) return;
    clearTimeout(timer);
    pendingBack.current.delete(id);
    if (exit) BackHandler.exitApp();
  }, []);

  const onMessage = useCallback(
    async (e: WebViewMessageEvent) => {
      let envelope: ShellEnvelope;
      try {
        envelope = JSON.parse(e.nativeEvent.data);
        const ad = (envelope as unknown as { syakSearchAd?: boolean })?.syakSearchAd;
        if (typeof ad === 'boolean') {
          if (e.nativeEvent.url.startsWith(origin + '/')) setSearchAd(ad);
          return;
        }
        const health = (envelope as unknown as { health?: string }).health;
        if (health && probe.acknowledge(health)) {
          recoveryCount.current = 0;
          return;
        }
      } catch {
        return;
      }
      if (!envelope?.id || !envelope.request) return;
      if (envelope.request.type === 'backHandled') {
        onBackHandled(envelope.request.id, envelope.request.exit);
      }
      const isSocialLogin = envelope.request.type === 'socialLogin';
      if (isSocialLogin) {
        socialLoginPending.current = true;
        probe.cancel();
      }
      try {
        const data = await handle(envelope.request, origin);
        send({ kind: 'response', id: envelope.id, ok: true, data: data ?? null });
      } catch (err) {
        const kind = envelope.request.type === 'socialLogin' ? socialErrorKind(err) : 'failed';
        send({
          kind: 'response',
          id: envelope.id,
          ok: false,
          error: { kind, message: err instanceof Error ? err.message : String(err) },
        });
      } finally {
        if (isSocialLogin) socialLoginPending.current = false;
      }
    },
    [send, onBackHandled, probe, origin],
  );

  // 우리 사이트가 아닌 주소로 이동하려 하면(네이버 예약·인스타·전화 등) 웹뷰 안에서 열지 않고
  // 네이티브로 넘긴다. 웹이 브리지(openExternal)를 쓰지만, 빠뜨린 링크의 안전장치다.
  const [ownerUrl, setOwnerUrl] = useState("");
  const onShouldStart = useCallback(
    (req: ShouldStartLoadRequest) => {
      if (['https://owner.themuselab.kr/dashboard','https://owner.themuselab.kr/dashboard?mode=member'].includes(req.url) && req.isTopFrame !== false) {
        setOwnerUrl(req.url);
        return false;
      }
      if (req.url === origin || req.url.startsWith(`${origin}/`) || req.url.startsWith('about:') || req.url.startsWith('data:')) return true;
      if (Platform.OS === 'ios' && (req as { isTopFrame?: boolean }).isTopFrame === false) return true;
      Linking.openURL(req.url).catch(() => {});
      return false;
    },
    [origin],
  );

  // 페이지보다 먼저 심는 정보: 실제 OS·셸 버전·안전 영역. 웹은 이걸로 셸 안인지 알고,
  // Apple 로그인 노출·여백 계산에 쓴다(bridge.types ShellInfo).
  const info: ShellInfo = {
    platform: Platform.OS === 'ios' ? 'ios' : 'android',
    version: Constants.expoConfig?.version ?? '0',
    insets: { top: insets.top, bottom: insets.bottom, left: insets.left, right: insets.right },
  };
  const beforeLoad = `window.__SYAK_ADFIT__ = ${Platform.OS === 'ios'}; window.__SYAK_ADFIT_COLLAPSE__ = true; window.__SYAK_ADFIT_FEED__ = ${!!adFitWeb}; window.__SYAK_SHELL__ = ${JSON.stringify(info)}; true;`;
  // 앱처럼: 페이지 확대(핀치 줌) 끄기. 지도 확대는 지도가 직접 처리한다.
  const afterLoad = `(function(){var m=document.querySelector('meta[name=viewport]');
    if(m){m.setAttribute('content','width=device-width, initial-scale=1, maximum-scale=1, user-scalable=no, viewport-fit=cover');}})(); true;`;

  // 로드 실패 시 흰 화면만 남으면 "앱이 죽은" 것처럼 보인다. 재시도 화면을 네이티브로 띄운다
  // (심사에서도 오프라인 상태가 빈 화면이면 지적 대상이다).
  if (failed) {
    return (
      <View className="flex-1 items-center justify-center gap-3" style={{ backgroundColor: colors.gray[900] }}>
        <Text className="text-body-l font-pretendard-medium" style={{ color: colors.white }}>
          연결에 실패했어요
        </Text>
        <Text className="text-body-m font-pretendard" style={{ color: colors.text.subtle }}>
          네트워크를 확인하고 다시 시도해 주세요
        </Text>
        <Pressable
          onPress={() => { recoveryCount.current = 0; reload(); }}
          className="mt-2 rounded-full px-5 py-2.5"
          style={{ backgroundColor: colors.primary[500] }}
        >
          <Text className="text-label-l font-pretendard-semibold" style={{ color: colors.white }}>
            다시 시도
          </Text>
        </Pressable>
      </View>
    );
  }

  return (
    // 화면 끝까지 채운다(여백은 웹이 셸이 넘겨준 insets로 직접 잡는다 — ShellInsets).
    <View className="flex-1" style={{ backgroundColor: colors.gray[900] }}>
      <Modal visible={!!ownerUrl} onRequestClose={() => setOwnerUrl('')} animationType="slide">
        <View style={{ flex: 1, paddingTop: insets.top, paddingBottom: insets.bottom, backgroundColor: '#212529' }}>
          <Pressable accessibilityRole="button" onPress={() => setOwnerUrl('')} style={{ padding: 14 }}>
            <Text style={{ color: '#fff' }}>‹  소비자 모드로 돌아가기</Text>
          </Pressable>
          {!!ownerUrl && <WebView
            sharedCookiesEnabled
            thirdPartyCookiesEnabled
            source={{ uri: ownerUrl }}
            startInLoadingState
            onShouldStartLoadWithRequest={({ url }) =>
              /^https:\/\/(owner\.themuselab\.kr|kauth\.kakao\.com|accounts\.kakao\.com|nid\.naver\.com|appleid\.apple\.com)\//.test(url)}
          />}
        </View>
      </Modal>
      {searchAd && firstLoaded && !ownerUrl && Platform.OS === 'ios' && <SearchAd top={insets.top} onVisible={onSearchAdVisible} />}
      {startUrl && (
        <WebView
          key={webKey}
          ref={webRef}
          source={{ uri: startUrl }}
          injectedJavaScriptBeforeContentLoaded={beforeLoad}
          injectedJavaScript={afterLoad}
          onMessage={onMessage}
          onShouldStartLoadWithRequest={onShouldStart}
          onOpenWindow={(ev) => Linking.openURL(ev.nativeEvent.targetUrl).catch(() => {})}
          onNavigationStateChange={(s) => {
            canGoBackRef.current = s.canGoBack;
            if (s.url === origin || s.url.startsWith(`${origin}/`)) currentUrl.current = s.url;
          }}
          // 로그인 쿠키(syak_access/syak_refresh)가 웹뷰 안에 저장되고 앱 재실행 후에도 유지된다.
          sharedCookiesEnabled
          thirdPartyCookiesEnabled
          // 위치는 웹뷰가 직접 쓰지 않고 브리지로 네이티브에 부탁한다(권한을 앱 하나로 일원화).
          geolocationEnabled={false}
          // iOS: 화면 왼쪽 끝 스와이프로 뒤로가기(네이티브 앱 같은 느낌)
          allowsBackForwardNavigationGestures
          // 지도·시트 제스처가 네이티브 스크롤과 싸우지 않게 웹에 맡긴다.
          bounces={false}
          overScrollMode="never"
          // 시스템 글꼴 크기 설정이 레이아웃을 깨지 않게(안드로이드)
          textZoom={100}
          setSupportMultipleWindows={false}
          // 동영상 광고가 전체 화면으로 튀지 않고 카드 안에서 재생되게 한다(AdFit HybridAd 필수 설정).
          allowsInlineMediaPlayback
          mediaPlaybackRequiresUserAction={false}
          contentInsetAdjustmentBehavior="never"
          style={{ backgroundColor: colors.gray[900] }}
          onContentProcessDidTerminate={probe.terminated}
          onRenderProcessGone={probe.terminated}
          onLoadStart={() => { setSearchAd(false); loadingDocument.current = true; probe.cancel(); }}
          onLoadEnd={() => { loadingDocument.current = false; probe.cancel(); setFirstLoaded(true); }}
          onError={() => setFailed(true)}
          onHttpError={({ nativeEvent }) => {
            if (nativeEvent.statusCode >= 500 && (nativeEvent.url === currentUrl.current || nativeEvent.url === startUrl)) setFailed(true);
          }}
        />
      )}
      {/* 웹과 같은 브랜드 배경. 네트워크 오류는 제한 시간 후 재시도로 전환한다. */}
      {!firstLoaded && (
        <View
          className="absolute inset-0 items-center justify-center"
          style={{ backgroundColor: colors.gray[900] }}
        >
          <Image source={require('../../assets/images/syak-symbol-glass.png')} style={{ width: 72, height: 72, marginBottom: 24 }} resizeMode="contain" />
          <ActivityIndicator color={colors.white} />
        </View>
      )}
    </View>
  );
}
