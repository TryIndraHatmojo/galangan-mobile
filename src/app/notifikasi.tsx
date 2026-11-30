import { StyleSheet, View } from 'react-native';

import { Message, ScreenHeader } from '@/components/ui/basics';
import { Colors } from '@/constants/theme';

// Placeholder: the API has no notification endpoint yet.
export default function NotificationsScreen() {
  return (
    <View style={styles.screen}>
      <ScreenHeader back title="Notifikasi" />
      <Message title="Belum ada notifikasi" detail="Pemberitahuan proyek akan muncul di sini." />
    </View>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
});
