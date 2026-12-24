import { useEffect, useRef, useState } from "react";

import { adCardHeight, creativeHeight, type feedAdLayout } from "./feedAdLayout";
import { feedAdUnit, loadFeedAd, prepareFeedAds } from "./feedAds";
import { FeedGuide } from "./FeedGuide";
import type { Guide } from "./feedGuideDeck";

/**
 * 홈 피드 광고 자리. 광고를 쓸 수 없거나(브라우저·추적 미동의·광고 없음) 준비 중이면 안내 카드를 보여준다.
 * 두 카드의 높이가 같아 바뀌어도 사진이 밀리지 않는다.
 */
export function FeedAd({ slot, guide, top, format, failed }: {
  slot: number;
  guide: Guide;
  top: number;
  format: NonNullable<ReturnType<typeof feedAdLayout>>;
  /** 광고가 없었던 자리. 스크롤로 다시 나타나도 또 요청하지 않는다. */
  failed: Set<number>;
}) {
  const { width, left } = format;
  const unit = feedAdUnit(width);
  const [allowed, setAllowed] = useState(false);
  const [empty, setEmpty] = useState(() => failed.has(slot));
  const waiting = useRef<HTMLDivElement>(null);
  const host = useRef<HTMLDivElement>(null);
  const wanted = !!unit && !empty;

  useEffect(() => {
    if (!wanted || allowed || !waiting.current) return;
    let alive = true;
    // 자리가 실제로 보일 때 준비한다. 앱을 켜자마자 추적 동의를 묻지 않는다.
    const observer = new IntersectionObserver((entries) => {
      if (!entries.some((entry) => entry.isIntersecting)) return;
      observer.disconnect();
      void prepareFeedAds().then((ok) => {
        if (alive && ok) setAllowed(true);
      });
    });
    observer.observe(waiting.current);
    return () => {
      alive = false;
      observer.disconnect();
    };
  }, [wanted, allowed]);

  useEffect(() => {
    if (!unit || empty || !allowed || !host.current) return;
    return loadFeedAd(host.current, { unit, width, height: creativeHeight, slot }, () => {
      failed.add(slot);
      setEmpty(true);
    });
  }, [unit, empty, allowed, width, slot, failed]);

  if (!wanted || !allowed) {
    return (
      <>
        <FeedGuide guide={guide} top={top} format={format} />
        {wanted && <div ref={waiting} aria-hidden style={{ position: "absolute", top, left, width, height: adCardHeight, pointerEvents: "none" }} />}
      </>
    );
  }
  return (
    <aside aria-label="광고" style={{
      position: "absolute", top, left, width, height: adCardHeight,
      display: "grid", justifyItems: "center", alignContent: "start",
      background: "rgba(128,128,128,.06)", borderRadius: 14,
    }}>
      <span style={{ fontSize: 11, lineHeight: "24px", fontWeight: 600 }}>광고</span>
      <div ref={host} style={{ width, height: creativeHeight, overflow: "hidden" }} />
    </aside>
  );
}
