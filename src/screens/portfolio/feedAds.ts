import { callShell } from "@/shell/bridgeClient";

// 광고 단위는 매체별로 발급된다. 웹(www)용 단위를 앱에서 쓰면 애드핏 정책 위반이라 따로 받는다.
const units: Record<number, string | undefined> = {
  300: process.env.EXPO_PUBLIC_ADFIT_FEED_UNIT_300,
  250: process.env.EXPO_PUBLIC_ADFIT_FEED_UNIT_250,
};

/** 이 화면에서 쓸 광고 단위. 피드 광고를 지원하는 앱 셸이 아니면(브라우저·이전 앱) 없다. */
export function feedAdUnit(width: number): string | undefined {
  const shell = window as Window & { __SYAK_ADFIT_FEED__?: boolean };
  return shell.__SYAK_ADFIT_FEED__ === true ? units[width] || undefined : undefined;
}

let ready: Promise<boolean> | undefined;
/**
 * 첫 광고 자리가 보일 때 한 번만 추적 동의를 묻고 웹뷰를 등록한다.
 * 거절해도 광고는 요청한다(1.0.4 이하 셸은 거절하면 false를 돌려준다).
 */
export function prepareFeedAds(): Promise<boolean> {
  ready ??= callShell({ type: "prepareFeedAds" })
    // 1.0.4·1.0.5 iOS 셸은 성공을 true가 아니라 숫자 1로 돌려준다.
    .then((ok) => Boolean(ok))
    .catch(() => false);
  return ready;
}

/** 광고 하나를 host에 불러온다. 돌려준 함수를 부르면 정리한다. */
export function loadFeedAd(
  host: HTMLElement,
  { unit, width, height, slot }: { unit: string; width: number; height: number; slot: number },
  onFail: () => void,
): () => void {
  const callback = `syakAdFail${width}_${slot}`;
  const globals = window as unknown as Record<string, unknown>;
  let active = true;
  const fail = () => {
    if (active) onFail();
  };
  const ins = document.createElement("ins");
  ins.className = "kakao_ad_area";
  ins.style.display = "none";
  Object.assign(ins.dataset, {
    adUnit: unit,
    adWidth: String(width),
    adHeight: String(height),
    adOnfail: callback,
  });
  globals[callback] = fail;
  const sdk = document.createElement("script");
  sdk.async = true;
  sdk.src = "https://t1.kakaocdn.net/kas/static/ba.min.js";
  sdk.onerror = fail;
  host.append(ins, sdk);
  // 스크립트가 막히거나 멈추면 실패 콜백이 오지 않는다.
  const timeout = setTimeout(() => {
    const frame = ins.querySelector("iframe");
    if (!frame?.offsetWidth || !frame.offsetHeight) fail();
  }, 3500);
  return () => {
    active = false;
    clearTimeout(timeout);
    if (globals[callback] === fail) delete globals[callback];
    host.replaceChildren();
  };
}
