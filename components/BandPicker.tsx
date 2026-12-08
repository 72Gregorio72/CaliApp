import { Txt, onInk } from '@/components/ui/kit';
import { UI, themed } from '@/constants/theme';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { BANDS, type Bands } from '@/lib/stats';
import { Pressable, StyleSheet, View } from 'react-native';

const MAX = 3; // bands of one size: tapping past it goes back to 0

/** Micro / Media / Grande buttons: each tap adds one band of that size, e.g. 1 media + 2 micro. */
export function BandPicker({ value, onChange }: { value?: Bands; onChange: (b: Bands) => void }) {
  const { primaryColor } = useCustomTheme();
  const v = value ?? [0, 0, 0];
  return (
    <View style={styles.row}>
      {BANDS.map(({ label }, i) => {
        const on = v[i] > 0;
        return (
          <Pressable
            key={label}
            onPress={() => onChange(v.map((c, k) => (k === i ? (c + 1) % (MAX + 1) : c)) as Bands)}
            style={[styles.btn, on && { backgroundColor: UI.ink, borderColor: UI.ink }]}
            accessibilityRole="button"
            accessibilityLabel={`Elastico ${label}: ${v[i]}. Tocca per aggiungerne uno`}
          >
            <Txt v="label" color={on ? onInk(primaryColor) : UI.text}>{on ? `${label} ×${v[i]}` : label}</Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = themed(() => StyleSheet.create({
  row: { flexDirection: 'row', gap: 8 },
  btn: { flex: 1, alignItems: 'center', paddingVertical: 10, borderRadius: 12, borderWidth: 1.5, borderColor: UI.border },
}));
