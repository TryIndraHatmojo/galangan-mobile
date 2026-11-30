import { Text, type TextProps } from 'react-native';

import { Colors, Fonts } from '@/constants/theme';

export type AppTextProps = TextProps & {
  size?: number;
  weight?: keyof typeof Fonts;
  color?: string;
};

export function AppText({ size = 14, weight = 'regular', color = Colors.text, style, ...props }: AppTextProps) {
  return (
    <Text
      {...props}
      style={[{ fontFamily: Fonts[weight], fontSize: size, lineHeight: Math.round(size * 1.35), color }, style]}
    />
  );
}
