import { Tabs } from 'expo-router/js-tabs';
import { Calendar, ClipboardCheck, House, SquareCheck, User, type LucideIcon } from 'lucide-react-native';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Colors, Fonts } from '@/constants/theme';
import { usePendingSubmissions } from '@/hooks/queries';
import { useAuth } from '@/providers/auth';

const icon = (Icon: LucideIcon) =>
  function TabIcon({ color }: { color: ColorValue }) {
    return <Icon size={24} color={color as string} strokeWidth={1.8} />;
  };

export default function TabLayout() {
  const { can, user } = useAuth();
  const insets = useSafeAreaInsets();
  const canInput = can('realisasi.manage');
  const canBrowse = canInput || can('ringkasan.view');
  const canApprove = can('realisasi.approve');
  // The server refuses to approve your own submission, so those are not counted as work for you.
  const waiting = (usePendingSubmissions().data ?? []).filter((entry) => entry.submitted_by.id !== user?.id).length;

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: Colors.primary,
        tabBarInactiveTintColor: Colors.textMuted,
        tabBarLabelStyle: { fontFamily: Fonts.semibold, fontSize: 12 },
        tabBarStyle: {
          backgroundColor: Colors.surface,
          borderTopColor: Colors.border,
          height: 64 + insets.bottom,
          paddingTop: 8,
        },
        sceneStyle: { backgroundColor: Colors.background },
      }}>
      <Tabs.Screen name="index" options={{ title: 'Beranda', tabBarIcon: icon(House) }} />
      <Tabs.Screen
        name="periode"
        options={{ title: 'Periode', tabBarIcon: icon(Calendar), ...(!canBrowse && { href: null }) }}
      />
      <Tabs.Screen
        name="input"
        options={{ title: 'Input', tabBarIcon: icon(SquareCheck), ...(!canInput && { href: null }) }}
      />
      <Tabs.Screen
        name="persetujuan"
        options={{
          title: 'Persetujuan',
          tabBarIcon: icon(ClipboardCheck),
          tabBarBadge: waiting > 0 ? waiting : undefined,
          ...(!canApprove && { href: null }),
        }}
      />
      <Tabs.Screen name="profil" options={{ title: 'Profil', tabBarIcon: icon(User) }} />
    </Tabs>
  );
}
