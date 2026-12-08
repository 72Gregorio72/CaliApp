import { THEMES, type ThemeId } from '@/constants/theme';
import Ionicons from '@expo/vector-icons/Ionicons';
import { Text, View } from 'react-native';

/** Theme tile drawn with the theme's own colors (not UI, which only holds the active theme). */
export function ThemePreview({ id, selected, borderColor, primary, secondary }: { id: ThemeId; selected?: boolean; borderColor?: string; primary?: string; secondary?: string }) {
  const t = THEMES[id];
  const p = t.palette;
  return (
    <View style={{ borderRadius: 16, padding: 10, gap: 8, backgroundColor: p.bg, borderWidth: 2, borderColor: selected && borderColor ? borderColor : p.border }}>
      <View style={{ backgroundColor: p.card, borderRadius: 10, padding: 8, gap: 6 }}>
        <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: p.text }} />
        <View style={{ height: 6, width: '45%', borderRadius: 3, backgroundColor: p.muted }} />
        <View style={{ flexDirection: 'row', gap: 4 }}>
          <View style={{ height: 14, flex: 1, borderRadius: 7, backgroundColor: primary ?? t.primary }} />
          <View style={{ height: 14, width: 14, borderRadius: 7, backgroundColor: secondary ?? t.secondary }} />
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <Text style={{ color: p.text, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>{t.name}</Text>
        {selected ? <Ionicons name="checkmark-circle" size={16} color={p.text} /> : null}
      </View>
    </View>
  );
}
