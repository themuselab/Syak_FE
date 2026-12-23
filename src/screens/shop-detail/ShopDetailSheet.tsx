import { BottomSheetScrollView } from '@gorhom/bottom-sheet';
import { RotateCcw } from 'lucide-react-native';
import { useEffect, useMemo } from 'react';
import { ActivityIndicator, Pressable, Text, View } from 'react-native';

import { track } from '@/shared/lib/analytics';
import { postReservationClick } from '@/shared/domain/reservation/reservation.api';
import { useShopSlots } from '@/shared/domain/reservation/reservation.queries';
import { useShop } from '@/shared/domain/shops/shops.queries';
import { useMyLocationStore } from '@/shared/lib/myLocation.store';
import { colors } from '@/shared/theme/colors';

import { DetailHeader } from './components/DetailHeader';
import { ReservationBar } from './components/ReservationBar';
import { ShopDetailBody } from './ShopDetailBody';
import { toShopDetailView } from './shopDetailToView';

type Props = {
  shopId: string;
  favorite: boolean;
  onToggleFavorite: () => void;
  expanded: boolean; // 시트 풀스크린 여부 — true일 때만 헤더·예약바 표시(접힘 35%는 본문 상단만)
  onCollapse: () => void; // 헤더 뒤로가기 → 시트 접기
  onExpand: () => void; // 접힌 상태에서 이름·사진 탭 → 전체 화면
  onClose: () => void; // 헤더 ✕ → 상세 닫고 목록으로(선택 해제)
  onOpenSlotAlert: (dayIndex: number) => void; // 빈자리 알림 시트 — 시트·토스트는 홈이 띄운다
};

// 홈 포커스 시트용 인라인 상세(특정샵 포커스 디자인 euK3A). 라우트 화면(ShopDetailScreen)과
// 같은 쿼리키(['shops',id]/['slots',id])·본문(ShopDetailBody)을 공유 — 시트에서 본 데이터가
// 라우트 진입 시 캐시로 재사용된다. 로그인 게이팅(LoginPromptModal)은 홈이 담당(onToggleFavorite).
export function ShopDetailSheet({
  shopId,
  favorite,
  onToggleFavorite,
  expanded,
  onCollapse,
  onExpand,
  onClose,
  onOpenSlotAlert,
}: Props) {
  const myLocation = useMyLocationStore((s) => s.coords);
  const shopQuery = useShop(shopId);
  const slotsQuery = useShopSlots(shopId);

  const shop = useMemo(
    () =>
      shopQuery.data ? toShopDetailView(shopQuery.data, slotsQuery.data?.slots ?? [], myLocation) : null,
    [shopQuery.data, slotsQuery.data, myLocation],
  );

  // GA4 shop_view: 홈 포커스 시트에 샵이 뜰 때 샵 id당 1회(데이터 도착 후 — category·구(region)를 실어야 해서).
  // 진입 경로(source)는 이동 직전 호출부가 markShopSource로 적어 둔다(없으면 'list'). 웹과 같은 이벤트.
  const detail = shopQuery.data;
  useEffect(() => {
    if (!detail) return;
    track.shopView({
      shopId: detail.id,
      isPartner: detail.isPartner,
      category: detail.categories[0] ?? null,
      region: detail.district,
      fallbackSource: 'list',
    });
  }, [detail?.id]); // eslint-disable-line react-hooks/exhaustive-deps -- 샵이 바뀔 때만

  // 로딩/에러: 접힘(35%) 상태에서도 보이도록 상단 배치(중앙 정렬이면 시트 아래 잘림).
  if (!shop) {
    return (
      <View className="flex-1 bg-dark-bg">
        {expanded && (
          <DetailHeader
            favorite={favorite}
            onToggleFavorite={onToggleFavorite}
            onBack={onCollapse}
            onClose={onClose}
          />
        )}
        {shopQuery.isError ? (
          <View className="items-center gap-3 pt-12">
            <Text className="text-body-m font-pretendard text-dark-muted">
              샵 정보를 불러오지 못했어요
            </Text>
            <Pressable
              accessibilityRole="button"
              onPress={() => shopQuery.refetch()}
              className="items-center gap-1"
              hitSlop={8}
            >
              <RotateCcw size={20} color={colors.dark.text} />
              <Text className="text-body-m font-pretendard text-dark-text">다시 시도</Text>
            </Pressable>
          </View>
        ) : (
          <View className="items-center pt-12">
            <ActivityIndicator color={colors.dark.pink} />
          </View>
        )}
      </View>
    );
  }

  return (
    <View className="flex-1 bg-dark-bg">
      {expanded && (
        <DetailHeader
            favorite={favorite}
            onToggleFavorite={onToggleFavorite}
            onBack={onCollapse}
            onClose={onClose}
          />
      )}

      {/* 하트는 항상 1개만. 풀스크린은 위 DetailHeader의 하트를 쓰므로 타이틀 하트를 끄고,
          헤더가 없는 접힘(35%)에서만 타이틀 하트를 노출한다(QA #58 — 중복 노출 수정). */}
      <ShopDetailBody
        shop={shop}
        slotsReady={!slotsQuery.isPending}
        favorite={favorite}
        onToggleFavorite={expanded ? undefined : onToggleFavorite}
        onTopPress={expanded ? undefined : onExpand}
        onOpenSlotAlert={onOpenSlotAlert}
        renderScroll={(scrollProps, ref) => <BottomSheetScrollView {...scrollProps} ref={ref} />}
      />

      {expanded && (
        <ReservationBar
          shopId={shop.id}
          isPartner={shop.isPartner}
          instagram={shop.instagram}
          phone={shop.phone}
          route={shop.bookingRoute}
          onReserveClick={(method) => {
            // 클릭 애널리틱스 — 실패해도 무시(fire-and-forget). 서버 집계는 기존대로 온라인 예약 버튼만.
            if (method !== 'phone') postReservationClick(shop.id).catch(() => {});
            // GA4 reserve_click (웹과 동일 이벤트) — 누를 때마다 1회. 버튼이 특정 시각을 고른 상태가 아니라 slot_date/time 없음.
            track.reserveClick({ shopId: shop.id, isPartner: shop.isPartner, method });
          }}
        />
      )}
    </View>
  );
}
