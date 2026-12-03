// Photos and documents to attach to a submission, kept on the device until it is sent.
import * as DocumentPicker from 'expo-document-picker';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { Camera, FileText, ImagePlus, Paperclip, X } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui/text';
import { Colors, Radius } from '@/constants/theme';
import { acceptFiles, DOCUMENT_TYPES, MAX_FILES, type AttachmentKind } from '@/lib/attachments';
import { fileSize } from '@/lib/format';
import type { LocalFile } from '@/lib/types';

type Props = {
  photos: LocalFile[];
  documents: LocalFile[];
  onChange: (next: { photos: LocalFile[]; documents: LocalFile[] }) => void;
  disabled?: boolean;
};

function ActionButton({
  label,
  icon: Icon,
  onPress,
  disabled,
}: {
  label: string;
  icon: typeof Camera;
  onPress: () => void;
  disabled?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [styles.action, (disabled || pressed) && styles.actionMuted]}>
      <Icon size={18} color={Colors.primary} />
      <AppText weight="semibold" color={Colors.primary}>
        {label}
      </AppText>
    </Pressable>
  );
}

export function AttachmentPicker({ photos, documents, onChange, disabled }: Props) {
  const [error, setError] = useState<string | null>(null);

  const add = (kind: AttachmentKind, incoming: LocalFile[]) => {
    const current = kind === 'photo' ? photos : documents;
    const { files, error: problem } = acceptFiles(kind, current, incoming);
    setError(problem);
    onChange(kind === 'photo' ? { photos: files, documents } : { photos, documents: files });
  };

  const remove = (kind: AttachmentKind, uri: string) => {
    setError(null);
    onChange(
      kind === 'photo'
        ? { photos: photos.filter((file) => file.uri !== uri), documents }
        : { photos, documents: documents.filter((file) => file.uri !== uri) },
    );
  };

  const toLocal = (assets: ImagePicker.ImagePickerAsset[]): LocalFile[] =>
    assets.map((asset, index) => ({
      uri: asset.uri,
      name: asset.fileName ?? `foto-${Date.now()}-${index + 1}.jpg`,
      mimeType: asset.mimeType ?? 'image/jpeg',
      size: asset.fileSize,
    }));

  const takePhoto = async () => {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      Alert.alert('Kamera tidak diizinkan', 'Aktifkan izin kamera di pengaturan perangkat untuk memotret.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 0.7 });
    if (!result.canceled) add('photo', toLocal(result.assets));
  };

  const pickPhotos = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: Math.max(1, MAX_FILES - photos.length),
      quality: 0.7,
    });
    if (!result.canceled) add('photo', toLocal(result.assets));
  };

  const pickDocuments = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: DOCUMENT_TYPES,
      multiple: true,
      copyToCacheDirectory: true,
    });
    if (result.canceled) return;
    add(
      'document',
      result.assets.map((asset) => ({
        uri: asset.uri,
        name: asset.name,
        mimeType: asset.mimeType ?? 'application/octet-stream',
        size: asset.size,
      })),
    );
  };

  return (
    <View style={styles.root}>
      <View style={styles.section}>
        <AppText weight="bold">
          Foto dokumentasi{' '}
          <AppText color={Colors.textMuted}>
            ({photos.length}/{MAX_FILES})
          </AppText>
        </AppText>
        <View style={styles.row}>
          <ActionButton label="Kamera" icon={Camera} onPress={takePhoto} disabled={disabled} />
          <ActionButton label="Galeri" icon={ImagePlus} onPress={pickPhotos} disabled={disabled} />
        </View>
        {photos.length > 0 && (
          <View style={styles.grid}>
            {photos.map((photo) => (
              <View key={photo.uri} style={styles.thumbWrap}>
                <Image source={{ uri: photo.uri }} style={styles.thumb} contentFit="cover" />
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={`Hapus ${photo.name}`}
                  hitSlop={6}
                  disabled={disabled}
                  onPress={() => remove('photo', photo.uri)}
                  style={styles.remove}>
                  <X size={14} color={Colors.surface} />
                </Pressable>
              </View>
            ))}
          </View>
        )}
      </View>

      <View style={styles.section}>
        <AppText weight="bold">
          Dokumen pendukung{' '}
          <AppText color={Colors.textMuted}>
            ({documents.length}/{MAX_FILES})
          </AppText>
        </AppText>
        <View style={styles.row}>
          <ActionButton label="Pilih dokumen" icon={Paperclip} onPress={pickDocuments} disabled={disabled} />
        </View>
        {documents.map((file) => (
          <View key={file.uri} style={styles.doc}>
            <FileText size={20} color={Colors.textMuted} />
            <View style={styles.docText}>
              <AppText numberOfLines={1}>{file.name}</AppText>
              {file.size !== undefined && (
                <AppText size={12} color={Colors.textMuted}>
                  {fileSize(file.size)}
                </AppText>
              )}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={`Hapus ${file.name}`}
              hitSlop={8}
              disabled={disabled}
              onPress={() => remove('document', file.uri)}>
              <X size={20} color={Colors.textMuted} />
            </Pressable>
          </View>
        ))}
        <AppText size={12} color={Colors.textMuted}>
          PDF, Word, atau Excel · maksimal 20 MB per file.
        </AppText>
      </View>

      {error && (
        <AppText color={Colors.danger} accessibilityLiveRegion="polite">
          {error}
        </AppText>
      )}
    </View>
  );
}

const THUMB = 76;

const styles = StyleSheet.create({
  root: { gap: 16 },
  section: { gap: 10 },
  row: { flexDirection: 'row', gap: 8, flexWrap: 'wrap' },
  action: {
    minHeight: 44,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderRadius: Radius.control,
    borderWidth: 1,
    borderColor: Colors.border,
    backgroundColor: Colors.surface,
  },
  actionMuted: { opacity: 0.55 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  thumbWrap: { width: THUMB, height: THUMB },
  thumb: { width: THUMB, height: THUMB, borderRadius: Radius.chip, backgroundColor: Colors.subtle },
  remove: {
    position: 'absolute',
    top: -6,
    right: -6,
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: Colors.navy800,
  },
  doc: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    padding: 10,
    borderRadius: Radius.chip,
    backgroundColor: Colors.subtle,
  },
  docText: { flex: 1 },
});
