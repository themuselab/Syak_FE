import { Star } from 'lucide-react-native';
import { Text, View } from 'react-native';

import { colors } from '@/shared/theme/colors';
import { PartnerBadge } from '@/shared/ui/PartnerBadge';

import { FavoriteHeart } from './FavoriteHeart';
import type { ShopDetailView } from '../shopDetailToView';

type Props = {
  shop: Pick<ShopDetailView, 'name' | 'category' | 'locationLabel' | 'rating' | 'reviewCount' | 'isPartner'>;
  // 홈 포커스 시트(35%)에서만 타이틀 행에 하트를 둔다. 라우트 화면은 헤더 하트를 쓴다.
  favorite?: boolean;
  onToggleFavorite?: () => void;
};

// 샵 이름 블록 (디자이너 시안 2026-10-15).
//   예쁜 네일  네일샵
//   320m 전농동 • ★ 4.9 (리뷰 98)
// 평점은 DB에 없어서 지금은 "리뷰 98"만 나온다(평점이 생기면 별과 함께 자동 노출).
export function ShopTitleBlock({ shop, favorite, onToggleFavorite }: Props) {
  const reviewText = shop.rating != null ? `${shop.rating.toFixed(1)} (리뷰 ${shop.reviewCount})` : `리뷰 ${shop.reviewCount}`;

  return (
    <View className="gap-1.5 px-5">
      <View className="flex-row items-center justify-between">
        <View className="flex-1 flex-row items-baseline gap-2 pr-2">
          <Text
            className="font-pretendard-semibold"
            numberOfLines={1}
            style={{ fontSize: 22, color: colors.dark.text, letterSpacing: -0.44, flexShrink: 1 }}
          >
            {shop.name}
          </Text>
          {!!shop.category && (
            // 이름이 길어도 "네일샵"은 줄지도 꺾이지도 않게 — 줄어드는 쪽은 이름(말줄임)
            <Text
              className="text-body-m font-pretendard"
              numberOfLines={1}
              style={{ color: colors.dark.muted, flexShrink: 0 }}
            >
              {shop.category}
            </Text>
          )}
        </View>
        {onToggleFavorite && (
          <FavoriteHeart favorite={!!favorite} onPress={onToggleFavorite} />
        )}
      </View>

      <View className="flex-row items-center">
        {!!shop.locationLabel && (
          <>
            <Text className="text-caption-m font-pretendard" style={{ color: colors.dark.muted }}>
              {shop.locationLabel}
            </Text>
            <Text className="mx-1.5 text-caption-m" style={{ color: colors.dark.hint }}>
              •
            </Text>
          </>
        )}
        {shop.rating != null && (
          <Star size={13} color={colors.accent.favorite} fill={colors.accent.favorite} style={{ marginRight: 3 }} />
        )}
        <Text className="text-caption-m font-pretendard" style={{ color: colors.dark.muted }}>
          {reviewText}
        </Text>
        {/* 샥 파트너 배지 — 메타 줄 오른쪽 끝(시안 2026-11 "파트너샵 마커") */}
        {shop.isPartner && (
          <View className="ml-auto">
            <PartnerBadge withSymbol dark />
          </View>
        )}
      </View>
    </View>
  );
}
