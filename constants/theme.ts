/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://reactnativeunistyles.vercel.app), etc.
 */

import { Platform } from 'react-native';

// Accent = primaryColor from CustomThemeContext, used as a fill or on `ink` surfaces
// (lime text on a light background is unreadable).
const LIGHT = {
  bg: '#F2F1EC',
  card: '#FFFFFF',
  surface: '#F2F1EC', // elements nested in a card (value boxes, chips)
  input: '#FFFFFF',
  border: '#E6E4DE',
  borderStrong: '#D4D2CB',
  text: '#141414',
  muted: '#6E6D68',
  subtle: '#A3A29C',
  ink: '#141414', // black buttons / dark cards, always with white text on top
  danger: '#E5484D',
  success: '#2F9E44',
};
export type Palette = typeof LIGHT;

const DARK: Palette = {
  bg: '#0F0F0E',
  card: '#1C1C1B',
  surface: '#272725',
  input: '#1C1C1B',
  border: '#2E2E2C',
  borderStrong: '#3E3E3B',
  text: '#F2F1EC',
  muted: '#A3A29C',
  subtle: '#6E6D68',
  ink: '#2E2E2C',
  danger: '#FF5A5F',
  success: '#3DBE5A',
};

/** Themes picked in Impostazioni: palette + suggested accents (applied on pick, still editable in Colori). */
export const THEMES = {
  light: { name: 'Chiaro', dark: false, palette: LIGHT, primary: '#C9F04A', secondary: '#FF8A65' },
  dark: { name: 'Scuro', dark: true, palette: DARK, primary: '#C9F04A', secondary: '#FF8A65' },
  ocean: {
    name: 'Oceano', dark: true, primary: '#7AA0FF', secondary: '#FF80AB',
    palette: { bg: '#0B1220', card: '#141C2E', surface: '#1D2740', input: '#141C2E', border: '#26314A', borderStrong: '#34405C', text: '#E8EEF8', muted: '#9AA6BD', subtle: '#64708A', ink: '#26314A', danger: '#FF6B6B', success: '#3DD68C' },
  },
  forest: {
    name: 'Foresta', dark: true, primary: '#7EE08A', secondary: '#FFD54F',
    palette: { bg: '#0C1410', card: '#15201A', surface: '#1E2B24', input: '#15201A', border: '#26352D', borderStrong: '#34463C', text: '#E9F2EC', muted: '#9BB0A3', subtle: '#64786C', ink: '#26352D', danger: '#FF5A5F', success: '#4ADE80' },
  },
  sand: {
    name: 'Sabbia', dark: false, primary: '#FF8A65', secondary: '#4CAF50',
    palette: { bg: '#F5EFE6', card: '#FFFBF5', surface: '#EFE6D8', input: '#FFFBF5', border: '#E6DCCB', borderStrong: '#D6C8B2', text: '#2B2118', muted: '#7A6B5A', subtle: '#AD9F8C', ink: '#2B2118', danger: '#D64545', success: '#2F9E44' },
  },
  beige: {
    name: 'Beige', dark: false, primary: '#C08552', secondary: '#6B8F71',
    palette: { bg: '#EDE3D1', card: '#F8F1E4', surface: '#E6DAC4', input: '#F8F1E4', border: '#DCCDB3', borderStrong: '#CBB898', text: '#3A2E1F', muted: '#7D6B52', subtle: '#A8977C', ink: '#3A2E1F', danger: '#C44536', success: '#3F8F4A' },
  },
  ruby: {
    name: 'Rubino', dark: true, primary: '#FF4D5E', secondary: '#FFB347',
    palette: { bg: '#160A0B', card: '#241113', surface: '#33181B', input: '#241113', border: '#3D1F22', borderStrong: '#52292D', text: '#F8E9EA', muted: '#C49A9E', subtle: '#8A6468', ink: '#3D1F22', danger: '#FF6B6B', success: '#4ADE80' },
  },
  orchid: {
    name: 'Orchidea', dark: true, primary: '#E879F9', secondary: '#F472B6',
    palette: { bg: '#140B1A', card: '#21122A', surface: '#2E1A3A', input: '#21122A', border: '#3A2347', borderStrong: '#4D2F5E', text: '#F6EAFB', muted: '#BFA0CF', subtle: '#846895', ink: '#3A2347', danger: '#FF5C8A', success: '#5EE6A8' },
  },
  candy: {
    name: 'Confetto', dark: false, primary: '#FF7AB6', secondary: '#9B7BFF',
    palette: { bg: '#FBEFF3', card: '#FFFFFF', surface: '#F6E1E9', input: '#FFFFFF', border: '#EFD3DE', borderStrong: '#E2BCCB', text: '#2A1720', muted: '#866273', subtle: '#B796A5', ink: '#2A1720', danger: '#D63A5A', success: '#2F9E44' },
  },
  amoled: {
    name: 'Nero puro', dark: true, primary: '#00E5FF', secondary: '#FF2D95',
    palette: { bg: '#000000', card: '#0E0E0E', surface: '#1A1A1A', input: '#0E0E0E', border: '#222222', borderStrong: '#333333', text: '#FFFFFF', muted: '#A0A0A0', subtle: '#666666', ink: '#1F1F1F', danger: '#FF453A', success: '#32D74B' },
  },
  sunset: {
    name: 'Tramonto', dark: true, primary: '#FF9F43', secondary: '#FF6B9A',
    palette: { bg: '#1A0F0A', card: '#281810', surface: '#372217', input: '#281810', border: '#42291C', borderStrong: '#573726', text: '#FCEFE6', muted: '#CFA68C', subtle: '#8F6B55', ink: '#42291C', danger: '#FF5A5F', success: '#6EE7A0' },
  },
  ice: {
    name: 'Ghiaccio', dark: false, primary: '#4DA3FF', secondary: '#00C2A8',
    palette: { bg: '#EEF3F8', card: '#FFFFFF', surface: '#E2EAF2', input: '#FFFFFF', border: '#D5DFEA', borderStrong: '#C0CEDD', text: '#13202E', muted: '#5F7186', subtle: '#95A4B5', ink: '#13202E', danger: '#E5484D', success: '#2F9E44' },
  },
  mint: {
    name: 'Menta', dark: false, primary: '#2BD99F', secondary: '#FFB020',
    palette: { bg: '#EDF6F1', card: '#FFFFFF', surface: '#DFEFE6', input: '#FFFFFF', border: '#CFE4D8', borderStrong: '#B6D4C3', text: '#10241A', muted: '#557063', subtle: '#8FA89B', ink: '#10241A', danger: '#E5484D', success: '#2F9E44' },
  },
  neon: {
    name: 'Neon', dark: true, primary: '#39FF14', secondary: '#FF00E5',
    palette: { bg: '#0A0A1A', card: '#13132B', surface: '#1C1C3D', input: '#13132B', border: '#26264F', borderStrong: '#343468', text: '#EDEBFF', muted: '#A09CD6', subtle: '#66629A', ink: '#26264F', danger: '#FF4D8D', success: '#39FF9F' },
  },
  graphite: {
    name: 'Grafite', dark: true, primary: '#88C0D0', secondary: '#EBCB8B',
    palette: { bg: '#16181C', card: '#1F2228', surface: '#2A2E35', input: '#1F2228', border: '#33373F', borderStrong: '#444953', text: '#ECEFF4', muted: '#A3AAB5', subtle: '#6B727D', ink: '#33373F', danger: '#FF6B6B', success: '#4ADE80' },
  },
} satisfies Record<string, { name: string; dark: boolean; palette: Palette; primary: string; secondary: string }>;
export type ThemeId = keyof typeof THEMES;
export const isThemeId = (v: unknown): v is ThemeId => typeof v === 'string' && v in THEMES;

/**
 * Current palette. Mutated in place by setPalette(); every StyleSheet that reads it is built
 * with themed() so it gets rebuilt too, and app/_layout remounts the screens so they re-read both.
 */
export const UI: Palette = { ...LIGHT };
const sheets: [object, () => object][] = [];

export function themed<T extends object>(make: () => T): T {
  const sheet = make();
  sheets.push([sheet, make]);
  return sheet;
}

export function setPalette(theme: ThemeId) {
  Object.assign(UI, THEMES[theme].palette);
  for (const [sheet, make] of sheets) Object.assign(sheet, make());
}

const dark = {
  get text() { return UI.text; },
  get background() { return UI.bg; },
  get tint() { return UI.text; },
  icon: '#9BA1A6',
  tabIconDefault: '#9BA1A6',
  get tabIconSelected() { return UI.text; },
};

export const Colors = { light: dark, dark };

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: 'system-ui',
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: 'ui-serif',
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: 'ui-rounded',
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: 'ui-monospace',
  },
  default: {
    sans: 'normal',
    serif: 'serif',
    rounded: 'normal',
    mono: 'monospace',
  },
  web: {
    sans: "system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif",
    serif: "Georgia, 'Times New Roman', serif",
    rounded: "'SF Pro Rounded', 'Hiragino Maru Gothic ProN', Meiryo, 'MS PGothic', sans-serif",
    mono: "SFMono-Regular, Menlo, Monaco, Consolas, 'Liberation Mono', 'Courier New', monospace",
  },
});
