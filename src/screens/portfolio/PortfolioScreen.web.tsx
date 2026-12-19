import { ServiceFooter } from "@/shared/consumer/ServiceFooter";
import { PORTFOLIO_CATEGORIES } from '@/shared/domain/portfolio/portfolio.types';
import { GlassNav } from '@/shared/consumer/GlassNav';
import { AvailableSlots } from "./AvailableSlots";
import { ShopAvatar } from "./ShopAvatar";
import { RegionOnboarding } from "./RegionOnboarding";
import { readPortfolioRegion, savePortfolioRegion } from "./portfolioRegion";
import { MyTab, ReservationTab } from "./MemberTabs.web";
import { useMemberData } from "./useMemberData";
import { memberRequest } from "./memberRequest";
import { useSavedDesigns } from "./useSavedDesigns";
import { PortfolioSearch } from "./PortfolioSearch.web";
import { router } from "expo-router";
import { useEffect, useRef, useState } from "react";
import { ChevronDown, ChevronLeft } from "lucide-react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import type {
  PortfolioCard,
  PortfolioFilters,
} from "@/shared/domain/portfolio/portfolio.types";
import {
  portfolioImageUrl,
  rememberPortfolioCategory,
  usePortfolioFeed,
} from "@/shared/domain/portfolio/usePortfolioFeed";

import { useAuthStore } from "@/shared/domain/auth/auth.store";
import { useDetailAccess } from '@/shared/domain/auth/useDetailAccess';
import { apiFetch } from '@/shared/api/client';

import { useHardwareBack } from "@/shared/lib/backStack";
import { markShopSource } from "@/shared/lib/analytics";
import { LoadMore, PortfolioGrid, V2Icon } from "./PortfolioPrimitives.web";
import "./portfolio.css";
import "./responsive.css";
import type { CSSProperties } from "react";

const initial: PortfolioFilters = {
  category: "",
  region: "",
  search: "",
  sort: "recommend",
};
function PhotoDetail({
  card,
  saved,
  onSave,
  saveError,
  onClose,
  onSelect,
}: {
  card: PortfolioCard;
  saved: boolean;
  onSave: () => void;
  saveError: string;
  onClose: () => void;
  onSelect: (card: PortfolioCard) => void;
}) {
  const related = usePortfolioFeed({ ...initial, shopId: card.shopId });
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    return () => element?.close();
  }, []);
  const openShop = () => {
    markShopSource(card.shopId, "portfolio");
    onClose();
    router.push({ pathname: "/shop/[id]", params: { id: card.shopId } });
  };
  return (
    <>
      <dialog
        className="v2-detail"
        ref={dialog}
        onCancel={(e) => {
          e.preventDefault();
          onClose();
        }}
      >
        <header className="v2-detail-bar">
          <button aria-label="사진 상세 닫기" onClick={onClose}>
            <ChevronLeft color="#dee2e6" size={24} />
          </button>
          <button
            aria-label={saved ? "디자인 저장 해제" : "디자인 저장"}
            aria-pressed={saved}
            onClick={onSave}
          >
            <V2Icon name={saved ? "heart-solid" : "heart-outline"} />
          </button>
        </header>
        <div className="v2-detail-content">
          {saveError && <p role="alert">{saveError}</p>}
          <img
            className="v2-detail-photo"
            src={portfolioImageUrl(card.imageUrl)}
            alt={`${card.shopName} ${card.category} 디자인`}
          />
          <p className="v2-muted">{card.category}</p>
          {card.treatmentName && <h2>{card.treatmentName}</h2>}
          {card.shopMinPrice != null && (
            <p className="v2-detail-price">
              샵 시술 {card.shopMinPrice.toLocaleString("ko-KR")}원부터
            </p>
          )}
          <button className="v2-shop-card" onClick={openShop}>
            <ShopAvatar src={card.shopImageUrl} name={card.shopName} />
            <span>
              <strong>{card.shopName}</strong>
              <small>{card.region}</small>
              {card.isPartner && (
                <small className="v2-primary-text">샥 파트너샵</small>
              )}
            </span>
          </button>
          <AvailableSlots key={card.shopId} shopId={card.shopId} />
          <h3>이 샵의 다른 디자인</h3>
          <PortfolioGrid
            items={related.items.filter((x) => x.id !== card.id)}
            onSelect={onSelect}
          />
          <LoadMore
            {...related}
            onMore={related.loadMore}
            onRetry={related.retry}
          />
          <a
            className="v2-source"
            href={card.sourceUrl}
            target="_blank"
            rel="noopener noreferrer"
          >
            사진 출처 · Instagram
          </a>
        </div>
        <footer>
          <button className="v2-primary" onClick={openShop}>
            예약 가능한 빈자리 보기
          </button>
        </footer>
      </dialog>
    </>
  );
}
export function PortfolioScreen() {
  const access=useDetailAccess();
  const insets = useSafeAreaInsets();
  const userId = useAuthStore((state) => state.user?.id);
  const [filters, setFilters] = useState<PortfolioFilters>(() => ({...initial,region:readPortfolioRegion()??''}));
  const [tab, setTab] = useState<"home" | "search" | "calendar" | "my">("home");
  const [draft, setDraft] = useState("");
  const [regionOpen, setRegionOpen] = useState(false);

  const [sortOpen, setSortOpen] = useState(false);
  const [photo, setPhoto] = useState<PortfolioCard | null>(null);
  const { status: authStatus, openDetail } = access;
  const entryHandled=useRef(false);
  useEffect(()=>{
    if(authStatus==='loading'||entryHandled.current)return;
    entryHandled.current=true;
    const photoId=new URLSearchParams(location.search).get('photo');
    if(photoId)void openDetail(`/home?photo=${encodeURIComponent(photoId)}`,()=>{
      void apiFetch<PortfolioCard>(`/portfolios/${encodeURIComponent(photoId)}`).then(setPhoto).catch(()=>{});
    });
  },[authStatus,openDetail]);
  const feed = usePortfolioFeed(filters);
  const designs = useSavedDesigns();
  const memberData = useMemberData(memberRequest, tab === "my", userId);
  const [memberStart, setMemberStart] = useState<"main" | "settings">("main");
  const browse = () => {
    setTab("home");
    setDraft("");
  };
  const openSettings = () => {
    setMemberStart("settings");
    setTab("my");
  };
  const searchLanding = tab === "search" && !draft.trim() && !filters.category;
  const openSearch = () => {
    setTab("search");
    setDraft("");
    setFilters((f) => ({ ...f, category: "", collection: "all", search: "" }));
  };
  const refreshRef = useRef(feed.refresh);
  refreshRef.current = feed.refresh;
  // The initial feed already includes session cookies. Only refresh for later account changes.
  const restoring = useAuthStore(state => state.status === 'loading');
  const initialSession = useRef(true);
  const previousUserId = useRef(userId);
  useEffect(() => {
    if (restoring) return;
    if (initialSession.current) {
      initialSession.current = false;
      previousUserId.current = userId;
      return;
    }
    if (previousUserId.current !== userId) {
      previousUserId.current = userId;
      refreshRef.current();
    }
  }, [userId, restoring]);
  useEffect(() => {
    const timer = setTimeout(
      () => setFilters((f) => ({ ...f, search: draft })),
      300,
    );
    return () => clearTimeout(timer);
  }, [draft]);
  useHardwareBack(Boolean(photo) || sortOpen, () => {
    if (photo) setPhoto(null);
    else setSortOpen(false);
  });
  function selectPhoto(card: PortfolioCard) {
    void access.openDetail(`/home?photo=${encodeURIComponent(card.id)}`,()=>{
      rememberPortfolioCategory(card.category, card.shopId);
      setPhoto(card);
    });
  }
  return (
    <main
      className="portfolio-v2"
      style={
        {
          "--v2-safe-top": `${insets.top}px`,
          "--v2-safe-bottom": `${insets.bottom}px`,
          "--v2-safe-left": `${insets.left}px`,
          "--v2-safe-right": `${insets.right}px`,
        } as CSSProperties
      }
    >
      <div className="v2-scroll" key={tab}>
        {tab === "home" && (
          <header className="v2-header">
            <div className="v2-brand">
              <V2Icon name="syak" />
              <button className="v2-region" onClick={() => setRegionOpen(true)}>
                {filters.region || "전체 지역"}
                <ChevronDown color="#dee2e6" size={16} />
              </button>
            </div>
            <button
              className="v2-bell"
              style={{ background: "none" }}
              aria-label="알림"
              onClick={() => router.push("/notifications")}
            >
              <V2Icon name="bell" />
            </button>
          </header>
        )}
        {tab === "search" && (
          <form className="v2-search" onSubmit={(e) => e.preventDefault()}>
            <V2Icon name="search" />
            <input
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="강남 네일 5만원 이하 찾아줘"
              aria-label="샵, 시술, 지역 검색"
            />
            {draft && (
              <button
                type="button"
                onClick={() => setDraft("")}
                aria-label="검색어 지우기"
              >
                ×
              </button>
            )}
          </form>
        )}
        {(tab === "home" || tab === "search") &&
          (searchLanding ? (
            <>
            <div style={{display:'flex',gap:8,flexWrap:'wrap',padding:'12px 16px'}}>
              {['추천해줘','네일 5만원 이하 찾아줘','오늘 빈자리 보여줘'].map(label =>
                <button key={label} type="button" className="v2-chip" onClick={()=>{setFilters(f=>({...f,collection:'all',sort:'recommend'}));setDraft(label)}}>{label}</button>)}
            </div>
            <PortfolioSearch
              region={filters.region}
              onSelect={selectPhoto}
              onCategory={(category) =>
                setFilters((f) => ({ ...f, category, collection: "all" }))
              }
            />
            </>
          ) : (
            <>
              <div className="v2-filters">
                <button
                  className="v2-sort"
                  aria-label="정렬 선택"
                  aria-expanded={sortOpen}
                  onClick={() => setSortOpen((v) => !v)}
                >
                  <V2Icon name="sort" />
                </button>
                <button
                  className={`v2-chip ${!filters.category && (!filters.collection || filters.collection === "all") ? "selected" : ""}`}
                  onClick={() =>
                    setFilters((f) => ({
                      ...f,
                      category: "",
                      collection: "all",
                    }))
                  }
                >
                  전체
                </button>
                {(
                  [
                    ["vacancy", "빈자리"],
                    ["deal", "핫딜"],
                  ] as const
                ).map(([collection, label]) => (
                  <button
                    key={collection}
                    data-collection={collection}
                    className={`v2-chip ${filters.collection === collection ? "selected" : ""}`}
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        collection:
                          f.collection === collection ? "all" : collection,
                      }))
                    }
                  >
                    {collection === "deal" && <V2Icon name="flame" />}
                    {label}
                  </button>
                ))}
                <span className="v2-filter-divider" aria-hidden="true" />
                {PORTFOLIO_CATEGORIES.map((category) => (
                  <button
                    key={category}
                    className={`v2-chip ${filters.category === category ? "selected" : ""}`}
                    onClick={() =>
                      setFilters((f) => ({
                        ...f,
                        category,
                      }))
                    }
                  >
                    {category}
                  </button>
                ))}
              </div>
              {sortOpen && (
                <div className="v2-sort-menu">
                  {(
                    [
                      ["recommend", "추천순"],
                      ["latest", "최신순"],
                    ] as const
                  ).map(([sort, label]) => (
                    <button
                      key={sort}
                      className={sort === filters.sort ? "selected" : ""}
                      onClick={() => {
                        setFilters((f) => ({ ...f, sort }));
                        setSortOpen(false);
                      }}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              )}
              {tab === "search" && feed.answer && !feed.error && (
                <div role="status" style={{margin:'8px 16px 14px',padding:14,borderRadius:16,background:'rgba(255,255,255,.07)',fontSize:14,lineHeight:1.6}}>
                  {feed.answer}
                  {feed.items.length>0 && <div className="v2-muted">가격은 시작가 기준이며 수집한 빈자리는 네이버에서 다시 확인해 주세요.</div>}
                </div>
              )}
              {feed.loading && !feed.items.length ? (
                <div
                  className="v2-grid v2-skeleton"
                  aria-label="사진을 불러오는 중"
                >
                  {Array.from({ length: 8 }, (_, i) => (
                    <div key={i} />
                  ))}
                </div>
              ) : (
                <PortfolioGrid feedAds items={feed.items} onSelect={selectPhoto} />
              )}
              {!feed.loading && !feed.error && !feed.items.length && (
                <div className="v2-empty">
                  <p>{filters.collection === "vacancy" ? "사장님이 공개한 빈자리를 여기서 만나보세요" : filters.collection === "deal" ? "사장님이 준비한 핫딜을 여기서 만나보세요" : "아직 등록된 디자인이 없어요."}</p>
                  {(filters.collection === "vacancy" || filters.collection === "deal") && <p className="v2-muted">지금은 사장님이 공개한 일정이 없어요.</p>}
                  <button
                    onClick={() => {
                      setFilters(initial);
                      setDraft("");
                    }}
                  >
                    전체 디자인 보기
                  </button>
                </div>
              )}
              <LoadMore
                {...feed}
                onMore={feed.loadMore}
                onRetry={feed.retry}
              />
            </>
          ))}
        {tab === "calendar" && (
          <ReservationTab onBrowse={browse} onSettings={openSettings} />
        )}
        {tab === "my" && (
          <MyTab
            key={memberStart}
            initialPage={memberStart}
            {...memberData}
            saved={designs.saved}
            onPhoto={selectPhoto}
            onShop={(id: string) => {
              markShopSource(id, "portfolio");
              router.push({ pathname: "/shop/[id]", params: { id } });
            }}
            onBrowse={browse}
            onAccount={() =>
              router.push(memberData.member ? "/account" : "/login")
            }
            onNotifications={() => router.push("/notifications")}
          />
        )}
        {(tab === "my" || ((tab === "home" || tab === "search") && !feed.loading && !feed.hasMore)) && <ServiceFooter />}
      </div>
      <GlassNav active={tab}>
        <button
          aria-label="홈" aria-pressed={tab === "home"}
          className={tab === "home" ? "selected" : ""}
          onClick={() => {
            setTab("home");
            setDraft("");
            feed.refresh();
          }}
        >
          <V2Icon name={tab === "home" ? "home" : "home-outline"} />
        </button>
        <button
          aria-label="검색" aria-pressed={tab === "search"}
          className={tab === "search" ? "selected" : ""}
          onClick={openSearch}
        >
          <V2Icon name={tab === "search" ? "search-solid" : "search"} />
        </button>
        <button
          aria-label="예약" aria-pressed={tab === "calendar"}
          className={tab === "calendar" ? "selected" : ""}
          aria-current={tab === "calendar" ? "page" : undefined}
          onClick={() => setTab("calendar")}
        >
          <V2Icon name={tab === "calendar" ? "calendar-solid" : "calendar"} />
        </button>
        <button
          aria-label="마이페이지" aria-pressed={tab === "my"}
          className={tab === "my" ? "selected" : ""}
          aria-current={tab === "my" ? "page" : undefined}
          onClick={() => {
            setMemberStart("main");
            setTab("my");
          }}
        >
          <V2Icon name={tab === "my" ? "user-solid" : "user"} />
        </button>
      </GlassNav>
      {photo && access.user && (
        <PhotoDetail
          key={photo.id}
          card={photo}
          saved={designs.saved.some((card) => card.id === photo.id)}
          onSave={() => designs.toggle(photo)}
          saveError={designs.error}
          onClose={() => setPhoto(null)}
          onSelect={selectPhoto}
        />
      )}
      {regionOpen && (
        <RegionOnboarding
          selected={filters.region}
          firstVisit={false}
          onClose={() => setRegionOpen(false)}
          onApply={(region) => {
            savePortfolioRegion(region);
            setFilters((f) => ({ ...f, region }));
            setRegionOpen(false);
          }}
        />
      )}
    </main>
  );
}
