import { CircleCheck } from 'lucide-react-native';
import { Pressable, Text, View } from 'react-native';

import { colors, shadow } from '@/shared/theme/colors';

// 빈자리 알림 신청 완료 토스트 (디자이너 시안 2026-10-29): ✓ 빈자리 알림 신청 완료!   [내역보기]
// 관심 동네 토스트(RegionToast)와 같은 카드 모양. 3초 뒤 사라진다(useSlotAlertSheet).
export function SlotAlertToast({ bottom, onPressHistory }: { bottom: number; onPressHistory: () => void }) {
  return (
    <View pointerEvents="box-none" className="absolute left-5 right-5" style={{ bottom }}>
      <View
        className="flex-row items-center gap-2 rounded-md border bg-dark-panel py-3 pl-4 pr-3"
        style={{ borderColor: colors.dark.lineStrong, ...shadow.md }}
      >
        <CircleCheck size={16} color={colors.dark.pink} />
        <Text
          className="flex-1 font-pretendard-semibold"
          style={{ fontSize: 14, color: colors.dark.text }}
        >
          빈자리 알림 신청 완료!
        </Text>
        <Pressable
          onPress={onPressHistory}
          hitSlop={6}
          className="rounded-full px-2.5 py-1"
          style={{ borderWidth: 1, borderColor: colors.dark.hint }}
        >
          <Text className="font-pretendard-medium" style={{ fontSize: 12, color: colors.dark.soft }}>
            내역보기
          </Text>
        </Pressable>
      </View>
    </View>
  );
}
