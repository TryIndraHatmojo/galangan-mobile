import { Check } from 'lucide-react-native';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { useProject } from '@/providers/project';

export function ProjectSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { projects, project, select } = useProject();
  const insets = useSafeAreaInsets();

  return (
    <Modal visible={visible} transparent animationType="slide" onRequestClose={onClose}>
      <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup daftar proyek" />
      <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
        <AppText size={18} weight="bold" style={styles.title}>
          Pilih proyek
        </AppText>
        <ScrollView>
          {projects.map((item) => (
            <Pressable
              key={item.id}
              accessibilityRole="button"
              accessibilityState={{ selected: item.id === project?.id }}
              onPress={() => {
                select(item.id);
                onClose();
              }}
              style={styles.row}>
              <View style={styles.text}>
                <AppText size={12} weight="semibold" color={Colors.textMuted}>
                  {item.code} · {item.yard}
                </AppText>
                <AppText size={15} weight="semibold">
                  {item.name}
                </AppText>
              </View>
              {item.id === project?.id && <Check size={20} color={Colors.primary} />}
            </Pressable>
          ))}
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: 'rgba(16,46,67,0.45)' },
  sheet: {
    maxHeight: '70%',
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.hero,
    borderTopRightRadius: Radius.hero,
    paddingTop: 18,
    paddingHorizontal: 20,
  },
  title: { marginBottom: 8 },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingVertical: 14,
    borderTopWidth: 1,
    borderTopColor: Colors.subtle,
  },
  text: { flex: 1 },
});
