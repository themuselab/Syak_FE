import { router } from 'expo-router';
import { useState } from 'react';
import { Pencil } from 'lucide-react-native';
import { Alert, Pressable, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useAuthStore } from '@/shared/domain/auth/auth.store';
import type { SocialProvider } from '@/shared/domain/auth/auth.types';
import { useMe, useWithdraw } from '@/shared/domain/user/user.queries';
import { colors } from '@/shared/theme/colors';
import { BackHeader } from '@/shared/ui/BackHeader';
import { LoginRequired } from '@/shared/ui/loginGate';

import { WithdrawConfirmModal } from './components/WithdrawConfirmModal';

const PROVIDER_LABEL: Record<SocialProvider, string> = {
  kakao: '카카오',
  naver: '네이버',
  apple: '애플',
};

// 계정 관리 (design.pen ZEDJC). 마이페이지 '계정 관리' 버튼에서 진입(회원 전용 노출이지만
// 딥링크 대비 비회원 게이팅 유지 — 알림 화면과 동일 정책).
// 닉네임 행 → 닉네임 설정 화면, 계정 탈퇴 → 확인 모달(o8fLU1) → DELETE /users/me → 로그인 화면.
export function AccountScreen() {
  const insets = useSafeAreaInsets();
  const user = useAuthStore((s) => s.user);
  const isLoggedIn = user != null;

  const { data: me } = useMe(isLoggedIn);
  const withdraw = useWithdraw();
  const [modalVisible, setModalVisible] = useState(false);

  // 서버 파생 우선, 조회 중엔 store 스냅샷 폴백(마이페이지와 동일).
  const nickname = me?.nickname ?? user?.nickname ?? null;
  const linkedLabel =
    me && me.linkedProviders.length > 0
      ? `${me.linkedProviders.map((p) => PROVIDER_LABEL[p]).join(', ')} 계정`
      : '-';

  const handleWithdraw = () => {
    if (withdraw.isPending) return;
    withdraw.mutate(undefined, {
      onSuccess: () => {
        setModalVisible(false);
        router.replace('/login'); // BE 체크리스트: 탈퇴 후 로컬 초기화 + 로그인 이동 (사용자 확정)
      },
      onError: () => {
        Alert.alert('탈퇴에 실패했어요', '잠시 후 다시 시도해 주세요.');
      },
    });
  };

  return (
    <View className="flex-1 bg-dark-bg">
      <BackHeader title="계정 관리" dark />
      {!isLoggedIn ? (
        <LoginRequired />
      ) : (
        <>
          <View style={{ paddingHorizontal: 20, paddingTop: 12 }}>
            {/* 닉네임 행 — 값 없으면 '설정하기'. 탭 → 닉네임 설정 화면 */}
            <Pressable
              accessibilityRole="button"
              onPress={() => router.push('/nickname')}
              className="flex-row items-center justify-between"
              style={{ paddingVertical: 12 }}
            >
              <Text className="font-pretendard-semibold" style={{ fontSize: 15, color: colors.dark.hint }}>
                닉네임
              </Text>
              {/* 미설정이면 "설정하기"를 진하게(눌러야 하는 행동), 설정돼 있으면 회색 값(시안).
                  값 옆 연필 = 눌러서 바꿀 수 있다는 표시(디자이너 요청 2026-10-22). */}
              <View className="flex-row items-center" style={{ gap: 6, flexShrink: 1 }}>
                <Text
                  className="font-pretendard-semibold"
                  style={{ fontSize: 15, color: nickname ? colors.dark.muted : colors.dark.soft, flexShrink: 1 }}
                  numberOfLines={1}
                >
                  {nickname ?? '설정하기'}
                </Text>
                <Pencil size={16} color={colors.dark.muted} />
              </View>
            </Pressable>

            {/* 연결된 계정 행 — 표시 전용 */}
            <View
              className="flex-row items-center justify-between"
              style={{ paddingVertical: 12 }}
            >
              <Text className="font-pretendard-semibold" style={{ fontSize: 15, color: colors.dark.hint }}>
                연결된 계정
              </Text>
              <Text className="font-pretendard-semibold" style={{ fontSize: 15, color: colors.dark.muted }}>
                {linkedLabel}
              </Text>
            </View>
          </View>

          <View className="flex-1" />

          {/* 계정 탈퇴 — 시안 2026-12: 옅은 외곽선 + 흰 글자 */}
          <View style={{ paddingHorizontal: 20, paddingBottom: insets.bottom + 24 }}>
            <Pressable
              accessibilityRole="button"
              onPress={() => setModalVisible(true)}
              className="items-center justify-center rounded-sm"
              style={{ paddingVertical: 12, borderWidth: 1, borderColor: colors.dark.lineStrong }}
            >
              <Text
                className="font-pretendard-semibold"
                style={{ fontSize: 16, color: colors.dark.text }}
              >
                계정 탈퇴
              </Text>
            </Pressable>
          </View>

          <WithdrawConfirmModal
            visible={modalVisible}
            onClose={() => setModalVisible(false)}
            onConfirm={handleWithdraw}
            confirming={withdraw.isPending}
          />
        </>
      )}
    </View>
  );
}
