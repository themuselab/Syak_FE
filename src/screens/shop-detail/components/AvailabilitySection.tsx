import { Bell, Info } from 'lucide-react-native';
import { useEffect, useRef, useState } from 'react';
import { Pressable, Text, View } from 'react-native';

import { colors } from '@/shared/theme/colors';

import type { AvailabilityDay } from '../shopDetailToView';

const TOOLTIP_MS = 3000;

type Props = {
  days: AvailabilityDay[];
  isPartner: boolean; // 빈자리 알림 카드는 샥 파트너 샵만 (2026-11 사장님 결정)
  onOpenSlotAlert: (dayIndex: number) => void;
  onSelectDay?: (dayIndex: number) => void; // 날짜 탭 선택 알림(GA4 slot_list_view) — 화면 동작과 무관
};

// "YYYY-MM-DD" → "10.01" (탭 안내용 날짜).
function monthDay(key: string): string {
  const [, m, d] = key.split('-');
  return m && d ? `${m}.${d}` : '';
}

// 예약 가능한 빈자리 섹션 (다크 시안 2026-12 "샵 상세-예약마감").
//   예약 가능한 빈자리 (i)        ← (i) 탭 → 말풍선 "오늘부터 3일간의 …"
//   ( 오늘 (화) | 내일 (수) | 모레 (목) )   ← 알약 모양 3등분 탭
//   15:00 · 15:30 · 16:00 · …     (없으면 패널 안에 "예약이 모두 마감되었어요")
//   [🔔 빈자리 알림받기]           → 알림 설정 시트(이 탭 날짜). 파트너 샵만.
export function AvailabilitySection({ days, isPartner, onOpenSlotAlert, onSelectDay }: Props) {
  const [selected, setSelected] = useState(0);
  const [tooltip, setTooltip] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const day = days[selected] ?? days[0];

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  const toggleTooltip = () => {
    if (timer.current) clearTimeout(timer.current);
    if (!tooltip) timer.current = setTimeout(() => setTooltip(false), TOOLTIP_MS);
    setTooltip(!tooltip);
  };

  if (!day) return null;

  return (
    <View className="gap-4">
      <View style={{ zIndex: 2 }}>
        <View className="flex-row items-center gap-1">
          <Text className="text-heading-m font-pretendard-semibold" style={{ color: colors.dark.text }}>
            예약 가능한 빈자리
          </Text>
          <Pressable onPress={toggleTooltip} hitSlop={8} accessibilityRole="button" accessibilityLabel="예약 가능 시간 안내">
            <Info size={16} color={colors.dark.muted} />
          </Pressable>
        </View>
        {tooltip && (
          <Pressable
            onPress={toggleTooltip}
            className="absolute rounded-sm px-3 py-2"
            style={{ top: 28, left: 0, backgroundColor: colors.dark.input }}
          >
            <Text className="text-caption-m font-pretendard" style={{ color: colors.dark.text }}>
              오늘부터 3일간의 예약 가능한 시간을 확인할 수 있어요.
            </Text>
          </Pressable>
        )}
      </View>

      <View className="flex-row rounded-full p-1.5" style={{ backgroundColor: colors.dark.panel }}>
        {days.map((d, i) => {
          const on = i === selected;
          return (
            <Pressable
              key={d.key}
              onPress={() => {
                setSelected(i);
                onSelectDay?.(i);
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
              accessibilityLabel={`${d.prefix} (${d.weekday}) ${monthDay(d.key)}`}
              className="h-10 flex-1 items-center justify-center rounded-full"
              style={{ backgroundColor: on ? colors.dark.input : 'transparent' }}
            >
              <Text
                className="text-body-m font-pretendard-semibold"
                style={{ color: on ? colors.dark.text : colors.dark.muted }}
              >
                {d.prefix} ({d.weekday})
              </Text>
            </Pressable>
          );
        })}
      </View>

      {day.times.length > 0 ? (
        <Text className="text-body-l font-pretendard-medium" style={{ color: colors.dark.text }}>
          {day.times.join(' · ')}
        </Text>
      ) : (
        <View className="items-center justify-center rounded-md py-6" style={{ backgroundColor: colors.dark.panel }}>
          {/* 둘째 줄은 알림을 받을 수 있는 파트너 샵에서만 — 비파트너에겐 지킬 수 없는 약속이다 */}
          <Text className="text-center text-body-m font-pretendard" style={{ color: colors.dark.muted }}>
            예약이 모두 마감되었어요{isPartner ? '\n새로운 빈자리가 생기면 알려드릴게요' : ''}
          </Text>
        </View>
      )}

      {isPartner && (
        <Pressable
          onPress={() => onOpenSlotAlert(selected)}
          accessibilityRole="button"
          className="h-12 flex-row items-center justify-center gap-2 rounded-sm border"
          style={{ borderColor: colors.dark.text }}
        >
          <Bell size={18} color={colors.dark.text} fill={colors.dark.text} />
          <Text className="text-label-l font-pretendard-semibold" style={{ color: colors.dark.text }}>
            빈자리 알림받기
          </Text>
        </Pressable>
      )}
    </View>
  );
}
