import { ArrowUpRight, Phone } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { openExternal } from '@/shared/lib/openExternal';
import type { BookingRouteType, ReservationRoute } from '@/shared/domain/shops/shops.types';
import { colors } from '@/shared/theme/colors';
import { InstagramIcon } from '@/shared/ui/InstagramIcon';
import { useNaverCta } from '@/shared/lib/useNaverCta';

type Props = {
  shopId: string;
  isPartner: boolean;
  instagram: { handle: string; url: string } | null;
  phone: string | null;
  route: ReservationRoute | null; // 온라인 예약 수단(네이버 우선, 없으면 카카오·톡톡)
  // 예약 버튼 클릭 애널리틱스 (fire-and-forget). method = 온라인 예약 수단(route.type) 또는 'phone'(전화예약).
  // 인스타 "둘러보기"는 예약이 아니라 구경이라 부르지 않는다.
  onReserveClick?: (method: BookingRouteType) => void;
};

// 하단 고정 예약 바 (디자이너 시안 2026-10-15).
//  왼쪽  : 인스타 있으면 [둘러보기] → 없고 전화 있으면 [전화예약] → 둘 다 없으면 버튼 없음
//  오른쪽: 온라인 예약 수단 있으면 초록 [네이버 예약 ↗]
//          없으면 회색 안내 "네이버 예약이 불가한 샵이에요"(누를 수 없음)
// 시안에는 네이버만 있지만, 네이버가 없고 카카오·톡톡 예약만 있는 샵은 그 수단을 같은 자리에
// 띄운다 — 예약 경로를 숨기면 손님이 예약할 방법이 사라진다.
export function ReservationBar({ shopId, isPartner, instagram, phone, route, onReserveClick }: Props) {
  const insets = useSafeAreaInsets();
  const open = openExternal;
  const cta = useNaverCta(shopId, isPartner, route?.type === 'naver' && !!route.value);

  let left: { icon: ReactNode; label: string; onPress: () => void } | null = null;
  if (instagram) {
    left = {
      icon: <InstagramIcon size={16} color={colors.dark.text} cutout={colors.dark.panel} filled />,
      label: '둘러보기',
      onPress: () => open(instagram.url),
    };
  } else if (phone) {
    left = {
      icon: <Phone size={16} color={colors.dark.text} fill={colors.dark.text} />,
      label: '전화예약',
      onPress: () => {
        onReserveClick?.('phone');
        open(`tel:${phone.replace(/[^\d+]/g, '')}`);
      },
    };
  }

  return (
    <View
      className="absolute bottom-0 left-0 right-0 bg-dark-bg"
      style={{
        borderTopLeftRadius: 20,
        borderTopRightRadius: 20,
        borderTopWidth: 1,
        borderTopColor: colors.dark.line,
        paddingTop: 12,
        paddingHorizontal: 16,
        paddingBottom: insets.bottom + 12,
      }}
    >
      <View className="flex-row gap-2">
        {left && (
          <Pressable
            accessibilityRole="button"
            onPress={left.onPress}
            className="flex-row items-center justify-center gap-1.5 rounded-sm"
            style={{ flex: 1, height: 48, backgroundColor: colors.dark.panel }}
          >
            {left.icon}
            <Text className="text-label-l font-pretendard-semibold" style={{ color: colors.dark.text }}>
              {left.label}
            </Text>
          </Pressable>
        )}

        {route ? (
          <Pressable
            accessibilityRole="button"
            onPress={() => {
              cta.onInteraction();
              onReserveClick?.(route.type);
              open(route.value);
            }}
            className="flex-row items-center justify-center gap-2 rounded-sm"
            style={{ flex: 2, height: 48, backgroundColor: colors.social.naverBooking }}
          >
            <Text className="text-label-l font-pretendard-semibold" style={{ color: colors.white }}>
              {route.type === 'naver' ? (cta.label ?? '네이버 예약') : route.label}
            </Text>
            <ArrowUpRight size={18} color={colors.white} />
          </Pressable>
        ) : (
          <View
            className="items-center justify-center rounded-sm"
            style={{ flex: 2, height: 48, backgroundColor: colors.dark.panel }}
          >
            <Text className="text-body-m font-pretendard" style={{ color: colors.dark.muted }}>
              네이버 예약이 불가한 샵이에요
            </Text>
          </View>
        )}
      </View>
    </View>
  );
}
