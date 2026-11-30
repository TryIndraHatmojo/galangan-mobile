// Design tokens sampled from the "Monitoring Galangan" canvas. The design is light only.

export const Colors = {
  navy900: '#102E43',
  navy800: '#12354B',
  navy700: '#1F4A63',
  navyTile: '#1D4051',
  navyTrack: '#2A5068',
  onNavyMuted: '#C7D8E0',
  mint: '#6CE3C3',
  mintLight: '#91F3DB',

  primary: '#087E69',
  primaryMuted: '#3F6F68',

  background: '#F3F7F8',
  surface: '#FFFFFF',
  subtle: '#EDF3F5',
  border: '#DBE5E8',
  borderStrong: '#B8C9CE',

  text: '#142B36',
  textMuted: '#516675',
  textSubtle: '#637683',

  target: '#F8BF73',
  planLine: '#C9861F',

  amberBg: '#FDF0DC',
  amberText: '#8C510E',
  successBg: '#E0F4EE',
  successText: '#075B53',
  danger: '#A44820',
  dangerOnNavy: '#FFB08A',
  dangerBg: '#FBEEE7',
  dangerText: '#6B3A1C',
} as const;

export const Fonts = {
  regular: 'InstrumentSans_400Regular',
  medium: 'InstrumentSans_500Medium',
  semibold: 'InstrumentSans_600SemiBold',
  bold: 'InstrumentSans_700Bold',
} as const;

export const Radius = {
  chip: 12,
  control: 14,
  card: 18,
  hero: 20,
} as const;
