import { ColorPicker } from '@/components/ColorPicker';
import { Button, IconButton, Row, Screen, Section, Txt } from '@/components/ui/kit';
import { ThemePreview } from '@/components/ThemePreview';
import { THEMES, UI } from '@/constants/theme';
import { router } from 'expo-router';
import { PRIMARY_COLOR_OPTIONS, SECONDARY_COLOR_OPTIONS, useCustomTheme } from '@/context/CustomThemeContext';
import { useState } from 'react';
import { Modal, Platform, Pressable, Switch, Text, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';

/** Segmented control: one option selected. */
function Seg<K extends string>({ value, options, onChange }: { value: K; options: readonly (readonly [K, string, string?])[]; onChange: (k: K) => void }) {
  return (
    <View style={{ flexDirection: 'row', backgroundColor: UI.surface, borderRadius: 14, padding: 4, gap: 4 }} accessibilityRole="tablist">
      {options.map(([key, label, color]) => {
        const on = value === key;
        return (
          <Pressable
            key={key}
            onPress={() => onChange(key)}
            accessibilityRole="tab"
            accessibilityState={{ selected: on }}
            style={{ flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, paddingVertical: 10, borderRadius: 10, backgroundColor: on ? UI.card : 'transparent' }}
          >
            {color ? <View style={{ width: 16, height: 16, borderRadius: 8, backgroundColor: color, borderWidth: 1, borderColor: UI.border }} /> : null}
            <Text style={{ color: on ? UI.text : UI.muted, fontWeight: '600' }}>{label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export default function SettingsScreen() {
  const { primaryColor, secondaryColor, setPrimaryColor, setSecondaryColor, theme, lbs, setLbs, pip, setPip } = useCustomTheme();
  const [colorsOpen, setColorsOpen] = useState(false);
  const [colorTarget, setColorTarget] = useState<'primary' | 'secondary'>('primary');

  return (
    <Screen title="Impostazioni">
      <Section title="Tema">
        {/* same tile as in Temi, with the user's current colors */}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ width: '31%' }}>
            <ThemePreview id={theme} primary={primaryColor} secondary={secondaryColor} />
          </View>
          <View style={{ flex: 1 }}>
            <Row icon="brush-outline" title="Cambia tema" subtitle={`${Object.keys(THEMES).length} temi disponibili`} onPress={() => router.push('/themes')} />
          </View>
        </View>
        <Row icon="color-palette-outline" title="Colori" subtitle="Primario e secondario" onPress={() => setColorsOpen(true)} />
      </Section>

      <Section title="Unità di peso">
        <Seg value={lbs ? 'lbs' : 'kg'} options={[['kg', 'Kg'], ['lbs', 'Lbs']] as const} onChange={k => setLbs(k === 'lbs')} />
        <Txt v="muted">I dati restano salvati in kg: cambia solo come li vedi e li inserisci.</Txt>
      </Section>

      {Platform.OS === 'android' ? (
        <Section title="Allenamento">
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ flex: 1 }}>
              <Txt>Finestra mobile (PiP)</Txt>
              <Txt v="muted">Uscendo dall&apos;app durante un allenamento compare una finestrella con timer e serie.</Txt>
            </View>
            <Switch value={pip} onValueChange={setPip} accessibilityLabel="Finestra mobile durante l'allenamento" />
          </View>
        </Section>
      ) : null}

      <Section title="Dati e video">
        <Row icon="save-outline" title="Backup dati" subtitle="File o appunti" onPress={() => router.push('/backup')} />
        <Row icon="logo-google" title="Google Drive" subtitle="Backup automatico" onPress={() => router.push('/google-drive')} />
        <Row icon="paper-plane-outline" title="Telegram" subtitle="Video divisi per giorno" onPress={() => router.push('/telegram')} />
      </Section>

      {/* full screen, no ScrollView: the color page must not move when dragging up/down */}
      <Modal visible={colorsOpen} animationType="slide" presentationStyle="fullScreen" onRequestClose={() => setColorsOpen(false)}>
        <SafeAreaProvider>
        <SafeAreaView style={{ flex: 1, backgroundColor: UI.bg, padding: 20, gap: 14 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Txt v="h2">Personalizza colori</Txt>
          <IconButton icon="close" label="Chiudi" onPress={() => setColorsOpen(false)} />
        </View>
        <Seg value={colorTarget} options={[['primary', 'Primario', primaryColor], ['secondary', 'Secondario', secondaryColor]] as const} onChange={setColorTarget} />
        {colorTarget === 'primary' ? (
          <ColorPicker key="primary" value={primaryColor} onChange={setPrimaryColor} presets={PRIMARY_COLOR_OPTIONS} />
        ) : (
          <ColorPicker key="secondary" value={secondaryColor} onChange={setSecondaryColor} presets={SECONDARY_COLOR_OPTIONS} />
        )}
        <View style={{ flex: 1 }} />
        <Button title="Fatto" onPress={() => setColorsOpen(false)} />
        </SafeAreaView>
        </SafeAreaProvider>
      </Modal>
    </Screen>
  );
}
