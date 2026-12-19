import { useEffect, useState } from 'react';
import { AppState, Platform, Text, View, requireNativeComponent, useWindowDimensions, type ViewProps } from 'react-native';

const Banner = Platform.OS === 'ios' ? requireNativeComponent<ViewProps & {
  onResult: (event: { nativeEvent: { filled: boolean } }) => void;
}>('SyakAdFit') : null;

export function SearchAd({ top }: { top: number }) {
  const { width } = useWindowDimensions();
  const [state, setState] = useState<'loading' | 'filled' | 'guide'>('loading');
  useEffect(() => {
    if (state !== 'loading') return;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const arm = (status: string) => {
      clearTimeout(timer);
      if (status === 'active') timer = setTimeout(() => setState('guide'), 3500);
    };
    arm(AppState.currentState);
    const subscription = AppState.addEventListener('change', arm);
    return () => { clearTimeout(timer); subscription.remove(); };
  }, [state]);
  if (!Banner || width < 320) return null;
  return (
    <View style={{ paddingTop: top, alignItems: 'center', backgroundColor: '#212529' }}>
      {state === 'guide' ? (
        <View style={{ height: 100, justifyContent: 'center', alignItems: 'center' }}>
          <Text style={{ color: 'white', fontWeight: '600' }}>마음에 드는 사진을 눌러 보세요</Text>
          <Text style={{ color: '#ced4da', marginTop: 6 }}>샵의 다른 디자인과 가격을 확인할 수 있어요.</Text>
        </View>
      ) : <Banner style={{ width: 320, height: 100 }}
        onResult={event => setState(event.nativeEvent.filled ? 'filled' : 'guide')} />}
    </View>
  );
}
