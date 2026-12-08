import { ThemePreview } from '@/components/ThemePreview';
import { Screen, Section, Txt } from '@/components/ui/kit';
import { THEMES, type ThemeId } from '@/constants/theme';
import { useCustomTheme } from '@/context/CustomThemeContext';
import { Pressable, View } from 'react-native';

const IDS = Object.keys(THEMES) as ThemeId[];

function Grid({ ids }: { ids: ThemeId[] }) {
  const { theme, setTheme, primaryColor } = useCustomTheme();
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
      {ids.map(id => {
        const t = THEMES[id];
        const on = id === theme;
        return (
          <Pressable
            key={id}
            onPress={() => setTheme(id)}
            accessibilityRole="radio"
            accessibilityState={{ selected: on }}
            accessibilityLabel={`Tema ${t.name}`}
            style={{ width: '31%' }}
          >
            <ThemePreview id={id} selected={on} borderColor={primaryColor} />
          </Pressable>
        );
      })}
    </View>
  );
}

export default function ThemesScreen() {
  return (
    <Screen>
      <Txt v="muted">Ogni tema imposta anche i suoi colori primario e secondario: puoi cambiarli dopo da Impostazioni → Colori.</Txt>
      <Section title="Chiari">
        <Grid ids={IDS.filter(id => !THEMES[id].dark)} />
      </Section>
      <Section title="Scuri">
        <Grid ids={IDS.filter(id => THEMES[id].dark)} />
      </Section>
    </Screen>
  );
}
