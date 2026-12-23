import { router } from 'expo-router';
import { ChevronLeft, X } from 'lucide-react-native';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { colors } from '@/shared/theme/colors';

import { FavoriteHeart } from './FavoriteHeart';

type Props = {
  favorite: boolean;
  onToggleFavorite: () => void;
  onBack?: () => void; // 미지정 시 라우터 뒤로가기 — 홈 포커스 시트에선 시트 접기 콜백 주입
  // ✕ = 상세를 닫고 지도로. 홈 시트에서만 넘긴다(뒤로가기는 "접기"라 동작이 다르다).
  onClose?: () => void;
};

// 링크·푸시로 바로 들어오면 돌아갈 화면이 없다 → 홈으로(시안 2026-12에서 ✕가 빠져 뒤로가기가 유일한 출구).
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

// 고정 헤더: 뒤로가기(좌) + 저장 하트(우). SafeArea 상단 여백 포함, 다크 배경.
export function DetailHeader({ favorite, onToggleFavorite, onBack, onClose }: Props) {
  const insets = useSafeAreaInsets();
  return (
    <View className="bg-dark-bg" style={{ paddingTop: insets.top }}>
      <View className="h-11 flex-row items-center justify-between pl-[17px] pr-5">
        <Pressable
          onPress={onBack ?? goBack}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="뒤로 가기"
        >
          <ChevronLeft size={26} color={colors.dark.soft} />
        </Pressable>
        <View className="flex-row items-center gap-4">
          <FavoriteHeart favorite={favorite} onPress={onToggleFavorite} />
          {onClose && (
            <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="닫기">
              <X size={24} color={colors.dark.soft} />
            </Pressable>
          )}
        </View>
      </View>
    </View>
  );
}
