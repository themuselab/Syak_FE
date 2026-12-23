import { router } from 'expo-router';
import { ChevronLeft } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors } from '@/shared/theme/colors';

// 공용 헤더. SafeArea 상단 여백 포함.
// 기본(라이트: 마이·즐겨찾기·알림) = 뒤로가기 줄 + 타이틀 줄. design.pen 헤더 기준.
// dark(계정 관리·닉네임, 시안 2026-12) = 뒤로가기 옆에 타이틀이 붙는 한 줄.
type Props = {
  title: string;
  onBack?: () => void;
  right?: ReactNode; // 뒤로가기 행 오른쪽 끝 액션(알림함 "편집"/"완료")
  dark?: boolean;
};

// 웹에서 주소로 바로 들어오면(웹 → 앱 계정 관리 링크, 새로고침) 돌아갈 화면이 없다 → 홈으로.
const goBack = () => (router.canGoBack() ? router.back() : router.replace('/home'));

export function BackHeader({ title, onBack, right, dark = false }: Props) {
  const insets = useSafeAreaInsets();
  const titleText = (
    <Text
      accessibilityRole="header"
      className="font-pretendard-semibold"
      style={{ fontSize: 20, letterSpacing: -0.4, color: dark ? colors.dark.text : '#000' }}
    >
      {title}
    </Text>
  );
  return (
    <View className={dark ? 'bg-dark-bg' : 'bg-white'} style={{ paddingTop: insets.top }}>
      <View className="h-11 flex-row items-center justify-between pl-[17px] pr-5">
        <View className="flex-row items-center gap-2">
          <Pressable
            onPress={onBack ?? goBack}
            hitSlop={8}
            accessibilityRole="button"
            accessibilityLabel="뒤로 가기"
          >
            {/* 뒤로가기는 앱 전체 < 모양으로 통일(디자이너 요청 2026-10-23, 검색창 < 와 같은 모양) */}
            <ChevronLeft size={26} color={dark ? colors.dark.soft : colors.gray[800]} />
          </Pressable>
          {dark && titleText}
        </View>
        {right}
      </View>
      {!dark && <View className="px-5 pb-4 pt-2">{titleText}</View>}
    </View>
  );
}
