import { useEffect, useState } from "react";
import { portfolioApiBase } from "@/shared/domain/portfolio/usePortfolioFeed";
import { shuffleGuides } from "./feedGuideDeck";

type Banner = { title: string; subtitle: string; category: string; image: string | null };

export function SearchBanner({ onCategory }: { onCategory: (category: string) => void }) {
  const [nativeAd, setNativeAd] = useState(false);
  const [guide] = useState(() => shuffleGuides()[0]);
  const [banner, setBanner] = useState<Banner>();
  useEffect(() => {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 3500);
    void fetch(portfolioApiBase + "/search-banners", {signal: controller.signal})
      .then(async response => {
        if (!response.ok) return;
        const items: Banner[] = await response.json();
        if (!controller.signal.aborted && Array.isArray(items))
          setBanner(items.find(item => item.title && ["네일", "헤어", "반영구"].includes(item.category)));
      }).catch(() => {}).finally(() => clearTimeout(timeout));
    return () => { clearTimeout(timeout); controller.abort(); };
  }, []);
  useEffect(() => {
    const shell = window as Window & { __SYAK_ADFIT__?: boolean; ReactNativeWebView?: { postMessage(value: string): void } };
    const bridge = shell.ReactNativeWebView;
    if (!shell.__SYAK_ADFIT__ || !bridge) return;
    const sync = () => {
      const active = !document.hidden && window.innerWidth >= 320;
      bridge.postMessage(JSON.stringify({ syakSearchAd: active }));
      setNativeAd(active);
    };
    sync();
    window.addEventListener("resize", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      window.removeEventListener("resize", sync);
      document.removeEventListener("visibilitychange", sync);
      bridge.postMessage(JSON.stringify({ syakSearchAd: false }));
    };
  }, []);
  if (nativeAd) return null;
  return <div className="search-ad-slot">
    {banner ? <button type="button" className="syak-search-guide" style={{ minHeight: 112, flexDirection: "row", gap: 14 }}
      onClick={() => onCategory(banner.category)}>
      {banner.image && <img alt="" width="96" height="72" style={{ borderRadius: 10, objectFit: "cover" }}
        src={portfolioApiBase + "/search-banners/" + encodeURIComponent(banner.image)}
        onError={event => { event.currentTarget.hidden = true; }} />}
      <span>광고 · {banner.category}<br/><strong>{banner.title}</strong><br/>{banner.subtitle}</span>
    </button> : <aside className="syak-search-guide" style={{ minHeight: 112 }}>
      <strong>{guide.title}</strong>
      {guide.email ? <a href={"mailto:" + guide.email}>{guide.email}</a> : guide.text}
    </aside>}
  </div>;
}
