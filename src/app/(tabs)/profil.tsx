import { LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { Card, ScreenHeader } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { getApiUrl } from '@/lib/api';
import { confirm } from '@/lib/dialog';
import { useAuth } from '@/providers/auth';

const PERMISSION_LABELS: Record<string, string> = {
  'ringkasan.view': 'Melihat ringkasan',
  'realisasi.manage': 'Mengisi realisasi',
  'rencana.manage': 'Mengelola rencana',
  'proyek.manage': 'Mengelola proyek',
  'form-builder.manage': 'Mengelola form builder',
  'wbs.manage': 'Mengelola WBS',
  'pengguna.manage': 'Mengelola pengguna',
  'peran.manage': 'Mengelola peran',
};

export default function ProfileScreen() {
  const { user, signOut } = useAuth();
  const [busy, setBusy] = useState(false);

  if (!user) return null;

  const askSignOut = () =>
    confirm({
      title: 'Keluar',
      message: 'Anda perlu masuk lagi untuk memakai aplikasi.',
      confirmText: 'Keluar',
      destructive: true,
      onConfirm: () => {
        setBusy(true);
        void signOut();
      },
    });

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Profil" titleSize={22} />
      <ScrollView contentContainerStyle={styles.content}>
        <Card style={styles.card}>
          <AppText size={18} weight="bold">
            {user.name}
          </AppText>
          <AppText color={Colors.textMuted}>{user.email}</AppText>
        </Card>

        <Card style={styles.card}>
          <AppText size={16} weight="bold">
            Hak akses
          </AppText>
          {user.permissions.length === 0 && <AppText color={Colors.textMuted}>Belum ada hak akses.</AppText>}
          {user.permissions.map((permission) => (
            <AppText key={permission} style={styles.row}>
              {PERMISSION_LABELS[permission] ?? permission}
            </AppText>
          ))}
        </Card>

        <Card style={styles.card}>
          <AppText size={12} color={Colors.textMuted}>
            Server
          </AppText>
          <AppText selectable>{getApiUrl()}</AppText>
        </Card>

        <Button title="Keluar" variant="outline" icon={LogOut} loading={busy} onPress={askSignOut} />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 12 },
  card: { gap: 6 },
  row: { borderTopWidth: 1, borderTopColor: Colors.subtle, paddingTop: 8 },
});
