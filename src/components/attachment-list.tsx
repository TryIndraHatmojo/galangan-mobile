// Attachments already stored on the server. Files sit behind auth, so every request carries the token.
import { File, Paths } from 'expo-file-system';
import { Image } from 'expo-image';
import { FileText, X } from 'lucide-react-native';
import { useState } from 'react';
import { ActivityIndicator, Alert, Modal, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { authHeaders } from '@/lib/api';
import { fileSize } from '@/lib/format';
import type { Attachment } from '@/lib/types';

const safeName = (name: string) => name.replace(/[^\w.-]+/g, '_');

async function openDocument(attachment: Attachment) {
  const target = new File(Paths.cache, `lampiran-${attachment.id}-${safeName(attachment.name)}`);
  const file = await File.downloadFileAsync(attachment.url, target, {
    headers: authHeaders(),
    idempotent: true,
  });
  if (!(await File.canPreview(file))) throw new Error('Tidak ada aplikasi di perangkat untuk membuka file ini.');
  await File.preview(file, { title: attachment.name });
}

export function AttachmentList({ attachments }: { attachments: Attachment[] }) {
  const [zoomed, setZoomed] = useState<Attachment | null>(null);
  const [opening, setOpening] = useState<number | null>(null);

  const photos = attachments.filter((a) => a.kind === 'photo');
  const documents = attachments.filter((a) => a.kind === 'document');
  if (attachments.length === 0) return null;

  const open = async (attachment: Attachment) => {
    setOpening(attachment.id);
    try {
      await openDocument(attachment);
    } catch (error) {
      Alert.alert('Dokumen tidak bisa dibuka', error instanceof Error ? error.message : 'Coba lagi.');
    } finally {
      setOpening(null);
    }
  };

  return (
    <View style={styles.root}>
      {photos.length > 0 && (
        <View style={styles.grid}>
          {photos.map((photo) => (
            <Pressable
              key={photo.id}
              accessibilityRole="imagebutton"
              accessibilityLabel={`Perbesar ${photo.name}`}
              onPress={() => setZoomed(photo)}>
              <Image
                source={{ uri: photo.url, headers: authHeaders() }}
                style={styles.thumb}
                contentFit="cover"
                recyclingKey={String(photo.id)}
              />
            </Pressable>
          ))}
        </View>
      )}

      {documents.map((doc) => (
        <Pressable
          key={doc.id}
          accessibilityRole="button"
          accessibilityLabel={`Buka ${doc.name}`}
          disabled={opening !== null}
          onPress={() => open(doc)}
          style={styles.doc}>
          <FileText size={20} color={Colors.primary} />
          <View style={styles.docText}>
            <AppText numberOfLines={1}>{doc.name}</AppText>
            <AppText size={12} color={Colors.textMuted}>
              {fileSize(doc.size)}
            </AppText>
          </View>
          {opening === doc.id && <ActivityIndicator color={Colors.primary} />}
        </Pressable>
      ))}

      <Modal visible={zoomed !== null} transparent animationType="fade" onRequestClose={() => setZoomed(null)}>
        <View style={styles.backdrop}>
          {zoomed && (
            <Image
              source={{ uri: zoomed.url, headers: authHeaders() }}
              style={styles.full}
              contentFit="contain"
              accessibilityLabel={zoomed.name}
            />
          )}
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Tutup"
            hitSlop={12}
            onPress={() => setZoomed(null)}
            style={styles.close}>
            <X size={24} color={Colors.surface} />
          </Pressable>
        </View>
      </Modal>
    </View>
  );
}

const THUMB = 76;

const styles = StyleSheet.create({
  root: { gap: 8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radius.chip, backgroundColor: Colors.subtle },
  doc: {
    minHeight: 48,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radius.chip,
    backgroundColor: Colors.subtle,
  },
  docText: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(0,0,0,0.92)', justifyContent: 'center' },
  full: { width: '100%', height: '80%' },
  close: { position: 'absolute', top: 48, right: 20, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
