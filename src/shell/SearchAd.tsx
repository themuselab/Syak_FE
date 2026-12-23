import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, Platform, View, requireNativeComponent, useWindowDimensions, type ViewProps } from 'react-native';

const Banner = Platform.OS === 'ios' ? requireNativeComponent<ViewProps & {
  onResult: (event: { nativeEvent: { filled: boolean } }) => void;
}>('SyakAdFit') : null;

const AD_HEIGHT = 100;
// 광고가 없었으면 이 시간 동안은 다시 요청하지 않는다(검색에 들어올 때마다 화면이 흔들리지 않게).
const EMPTY_TTL_MS = 10 * 60 * 1000;
// 접혀 있던 자리에 광고가 나타난 직후의 탭은 검색창을 누르려던 것일 수 있어 잠깐 받지 않는다.
const TAP_GUARD_MS = 600;

// 앱이 켜져 있는 동안의 마지막 결과. 로딩 중 자리를 미리 비울지 접어 둘지 이 값으로 정한다.
let last: { filled: boolean; at: number } | null = null;

/**
 * 검색 탭 상단 네이티브 배너. 광고가 실제로 있을 때만 자리를 차지한다.
 * 로딩 중: 직전에 광고가 나왔으면 자리를 유지하고, 아니면(처음·직전 미충전) 접어 둔 채 불러온다.
 * onVisible: 셸이 상태바 여백까지 덮는지 웹에 알린다(웹의 상단 여백 이중 적용 방지).
 */
export function SearchAd({ top, onVisible }: { top: number; onVisible: (visible: boolean) => void }) {
  const { width } = useWindowDimensions();
  const [state, setState] = useState<'loading' | 'filled' | 'empty'>(() =>
    last && !last.filled && Date.now() - last.at < EMPTY_TTL_MS ? 'empty' : 'loading');
  const reserved = useRef(last?.filled === true).current;
  const [tappable, setTappable] = useState(reserved);
  const finish = useCallback((filled: boolean) => {
    last = { filled, at: Date.now() };
    setState(filled ? 'filled' : 'empty');
  }, []);
  useEffect(() => {
    if (state !== 'loading') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = (status: string) => {
      clearTimeout(timer);
      if (status === 'active') timer = setTimeout(() => finish(false), 3500);
    };
    arm(AppState.currentState);
    const subscription = AppState.addEventListener('change', arm);
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [state, finish]);
  useEffect(() => {
    if (state !== 'filled') return;
    const timer = setTimeout(() => setTappable(true), TAP_GUARD_MS);
    return () => clearTimeout(timer);
  }, [state]);

  const mounted = !!Banner && width >= 320 && state !== 'empty';
  const visible = mounted && (state === 'filled' || reserved);
  useEffect(() => { onVisible(visible); }, [visible, onVisible]);
  if (!Banner || !mounted) return null;
  return (
    // 접힌 동안에도 배너를 떼지 않는다 — 다시 붙이면 광고를 한 번 더 요청한다.
    <View
      pointerEvents={tappable ? 'auto' : 'none'}
      style={{ height: visible ? top + AD_HEIGHT : 0, overflow: 'hidden', alignItems: 'center', backgroundColor: '#212529' }}
    >
      <Banner style={{ width: 320, height: AD_HEIGHT, marginTop: top }}
        onResult={event => finish(event.nativeEvent.filled)} />
    </View>
  );
}
