import { X } from 'lucide-react-native';
import { Modal, Pressable, Text, View } from 'react-native';
import { useHardwareBack } from '@/shared/lib/backStack';
import { colors, shadow } from '@/shared/theme/colors';

type Props = {
  visible: boolean;
  onClose: () => void; // X·계속 이용하기·딤 탭
  onConfirm: () => void; // "계정 탈퇴" 텍스트 탭
  confirming?: boolean; // 탈퇴 요청 진행 중 — 중복 탭 방지
};

// 계정 탈퇴 확인 모달 (design.pen o8fLU1 — 딤 #00000099, 카드 r20, 계속 이용하기 우선 버튼).
export function WithdrawConfirmModal({ visible, onClose, onConfirm, confirming }: Props) {
  // 안드 물리 뒤로가기(웹뷰 셸) = 닫기. 웹에선 Modal onRequestClose가 안 불려 따로 건다(backStack).
  useHardwareBack(visible, onClose);
  return (
    <Modal visible={visible} transparent animationType="fade" onRequestClose={onClose}>
      <Pressable
        className="flex-1 items-center justify-center px-5"
        style={{ backgroundColor: colors.overlay.dim }}
        onPress={onClose}
      >
        {/* 카드 탭은 닫힘 전파 차단 */}
        <Pressable
          onPress={() => {}}
          className="w-full rounded-[20px] bg-dark-panel"
          style={{
            paddingTop: 20,
            paddingRight: 20,
            paddingBottom: 16,
            paddingLeft: 20,
            gap: 28,
            ...shadow.modal,
          }}
        >
          <View className="gap-2">
            <View className="flex-row justify-end">
              <Pressable onPress={onClose} hitSlop={8} accessibilityRole="button" accessibilityLabel="닫기" className="p-[5px]">
                <X size={20} color={colors.dark.muted} />
              </Pressable>
            </View>
            <View className="gap-2">
              <Text
                className="text-center font-pretendard-semibold"
                style={{ fontSize: 18, color: colors.dark.text }}
              >
                계정을 탈퇴하시겠어요?
              </Text>
              <Text
                className="text-center font-pretendard"
                style={{ fontSize: 14, lineHeight: 20, color: colors.dark.muted }}
              >
                예약 내역, 즐겨찾기, 취소석 알림에 관한 모든 내용이 삭제되며 복구할 수 없어요
              </Text>
            </View>
          </View>

          <View className="gap-3">
            <Pressable
              onPress={onClose}
              className="h-12 items-center justify-center rounded-sm bg-primary-500"
            >
              <Text className="font-pretendard-semibold text-white" style={{ fontSize: 16 }}>
                계속 이용하기
              </Text>
            </Pressable>
            <Pressable onPress={onConfirm} disabled={confirming} hitSlop={8}>
              <Text
                className="text-center font-pretendard"
                style={{ fontSize: 14, color: colors.dark.muted, opacity: confirming ? 0.4 : 1 }}
              >
                계정 탈퇴
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Pressable>
    </Modal>
  );
}
