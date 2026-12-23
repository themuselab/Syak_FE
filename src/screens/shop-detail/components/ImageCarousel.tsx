import { ScrollView, View } from 'react-native';
import { sizedImage } from '@/shared/lib/image';
import { colors } from '@/shared/theme/colors';
import { ShopPhoto } from '@/shared/ui/ShopPhoto';

type Props = {
  photos: string[];
};

// 가로 스크롤 이미지 캐러셀 (상세 photos = 갤러리 전체). 사진 없으면 회색 placeholder 유지(레이아웃 보존).
export function ImageCarousel({ photos }: Props) {
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ height: 152 }}
      contentContainerStyle={{ paddingHorizontal: 20, gap: 6 }}
    >
      {photos.length > 0
        ? photos.map((uri, i) => (
            <ShopPhoto
              key={`${uri}-${i}`}
              source={{ uri: sizedImage(uri, 'carousel') }}
              cachePolicy="memory-disk"
              style={{ width: 126, height: 152, borderRadius: 16 }}
              contentFit="cover"
              fallbackColor={colors.dark.panel}
            />
          ))
        : Array.from({ length: 3 }).map((_, i) => (
            <View
              key={i}
              style={{ width: 126, height: 152, borderRadius: 16, backgroundColor: colors.dark.panel }}
            />
          ))}
    </ScrollView>
  );
}
