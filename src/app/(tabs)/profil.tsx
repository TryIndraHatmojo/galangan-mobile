import { LogOut, Server } from 'lucide-react-native';
import { useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';

import { ServerSheet } from '@/components/server-sheet';
import { Card, ScreenHeader } from '@/components/ui/basics';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors } from '@/constants/theme';
import { getApiUrl } from '@/lib/api';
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
  const [serverOpen, setServerOpen] = useState(false);

  if (!user) return null;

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
          <Button title="Ubah alamat server" variant="outline" icon={Server} onPress={() => setServerOpen(true)} />
        </Card>

        <Button title="Keluar" variant="outline" icon={LogOut} onPress={() => void signOut()} />
      </ScrollView>

      {/* The session belongs to the old server, so changing the address signs out first. */}
      {serverOpen && (
        <ServerSheet
          onClose={() => setServerOpen(false)}
          beforeChange={signOut}
          note="Setelah alamat diganti, Anda perlu masuk lagi."
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  content: { padding: 20, gap: 12 },
  card: { gap: 6 },
  row: { borderTopWidth: 1, borderTopColor: Colors.subtle, paddingTop: 8 },
});
