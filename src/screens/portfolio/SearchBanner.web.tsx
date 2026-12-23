import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { portfolioApiBase } from "@/shared/domain/portfolio/usePortfolioFeed";
import { onShellEvent } from "@/shell/bridgeClient";

type Banner = { title: string; subtitle: string; category: string; image: string | null };
type AdShell = Window & {
  __SYAK_ADFIT__?: boolean;
  __SYAK_ADFIT_COLLAPSE__?: boolean;
  ReactNativeWebView?: { postMessage(value: string): void };
};

// 탭을 오갈 때마다 안내 → 배너로 바뀌어 보이지 않게 마지막 응답을 기억한다.
let lastBanner: Banner | undefined;

// 셸 광고가 상태바 여백까지 덮는 동안에는 웹의 상단 여백을 뺀다(responsive.css).
const coverTop = (covered: boolean) =>
  document.documentElement.toggleAttribute("data-native-search-ad", covered);

export function SearchBanner({ onCategory }: { onCategory: (category: string) => void }) {
  const [nativeAd, setNativeAd] = useState(false);
  const [banner, setBanner] = useState(lastBanner);
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    void fetch(portfolioApiBase + "/search-banners", {signal: controller.signal})
      .then(async response => {
        if (!response.ok) return;
        const items: Banner[] = await response.json();
        if (!controller.signal.aborted && Array.isArray(items)) {
          lastBanner = items.find(item => item.title && ["네일", "헤어", "반영구"].includes(item.category));
          setBanner(lastBanner);
        }
      }).catch(() => {}).finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, []);
  // 포커스 기준: 샵 상세로 넘어가도 이 화면은 뒤에 남아 있어, 마운트 기준이면 광고가 다른 화면 위에 남는다.
  useFocusEffect(useCallback(() => {
    const shell = window as AdShell;
    const bridge = shell.ReactNativeWebView;
    if (!shell.__SYAK_ADFIT__ || !bridge) return;
    // 이전 셸은 결과를 알려주지 않고, 요청하면 항상 상단 영역을 차지한다.
    const reportsResult = shell.__SYAK_ADFIT_COLLAPSE__ === true;
    const show = (visible: boolean) => { coverTop(visible); setNativeAd(visible); };
    const sync = () => {
      const active = !document.hidden && window.innerWidth >= 320;
      bridge.postMessage(JSON.stringify({ syakSearchAd: active }));
      if (!active) show(false);
      else if (!reportsResult) show(true);
    };
    const unsubscribe = onShellEvent("searchAd", msg => {
      if (msg.kind === "event" && msg.event === "searchAd") show(msg.visible);
    });
    sync();
    window.addEventListener("resize", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      unsubscribe();
      window.removeEventListener("resize", sync);
      document.removeEventListener("visibilitychange", sync);
      bridge.postMessage(JSON.stringify({ syakSearchAd: false }));
      show(false);
    };
  }, []));
  if (nativeAd) return null;
  // 안내와 배너의 높이가 같아 응답이 늦거나 실패해도 아래 디자인이 밀리지 않는다.
  return <div className="search-ad-slot">
    {banner ? <button type="button" className="syak-search-partner" onClick={() => onCategory(banner.category)}>
      {banner.image && <img alt="" width="96" height="72"
        src={portfolioApiBase + "/search-banners/" + encodeURIComponent(banner.image)}
        onError={event => { event.currentTarget.hidden = true; }} />}
      <span><small>광고 · {banner.category}</small><strong>{banner.title}</strong><small>{banner.subtitle}</small></span>
    </button> : <SearchIntro />}
  </div>;
}

function SearchIntro() {
  return <div className="syak-search-guide">
    <strong>취향에 맞는 디자인을 찾아보세요</strong>
    <span>마음에 드는 디자인을 누르면 샵과 가격을 확인할 수 있어요.</span>
  </div>;
}
