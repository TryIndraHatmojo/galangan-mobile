import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Pressable, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { DEFAULT_API_URL, getApiUrl, normalizeApiUrl, saveApiUrl } from '@/lib/api';

// Mount only while open, so the input always starts from the address in use.
export function ServerSheet({
  onClose,
  onSaved,
  beforeChange,
  note,
}: {
  onClose: () => void;
  onSaved?: () => void;
  /** Runs only when the address really changes, while the old one is still in use. */
  beforeChange?: () => Promise<void>;
  note?: string;
}) {
  const insets = useSafeAreaInsets();
  const [url, setUrl] = useState(getApiUrl);
  const [error, setError] = useState<string | null>(null);

  const change = (value: string) => {
    setUrl(value);
    setError(null);
  };

  const save = async () => {
    // An empty input means going back to the default.
    const next = url.trim() ? normalizeApiUrl(url) : DEFAULT_API_URL;
    if (!next) {
      setError('Alamat server tidak valid. Contoh: 192.168.1.10:8000');
      return;
    }
    try {
      if (next !== getApiUrl()) await beforeChange?.();
      await saveApiUrl(next);
    } catch {
      setError('Gagal menyimpan alamat server. Coba lagi.');
      return;
    }
    onSaved?.();
    onClose();
  };

  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <KeyboardAvoidingView behavior="padding" style={styles.container}>
        <Pressable style={styles.backdrop} onPress={onClose} accessibilityLabel="Tutup pengaturan server" />
        <View style={[styles.sheet, { paddingBottom: insets.bottom + 16 }]}>
          <AppText size={18} weight="bold">
            Pengaturan server
          </AppText>
          <View style={styles.field}>
            <AppText weight="semibold">Alamat server</AppText>
            <TextInput
              value={url}
              onChangeText={change}
              accessibilityLabel="Alamat server"
              placeholder={DEFAULT_API_URL}
              placeholderTextColor={Colors.textSubtle}
              keyboardType="url"
              autoCapitalize="none"
              autoCorrect={false}
              returnKeyType="done"
              onSubmitEditing={save}
              style={styles.input}
            />
          </View>
          <AppText size={12} color={Colors.textMuted}>
            Alamat bawaan: {DEFAULT_API_URL}
          </AppText>
          {note && <AppText color={Colors.textMuted}>{note}</AppText>}
          {error && (
            <AppText color={Colors.dangerText} accessibilityLiveRegion="polite">
              {error}
            </AppText>
          )}
          <Button title="Simpan" onPress={save} />
          <Button title="Gunakan alamat bawaan" variant="outline" onPress={() => change(DEFAULT_API_URL)} />
        </View>
      </KeyboardAvoidingView>
    </Modal>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  backdrop: { flex: 1, backgroundColor: 'rgba(16,46,67,0.45)' },
  sheet: {
    backgroundColor: Colors.surface,
    borderTopLeftRadius: Radius.hero,
    borderTopRightRadius: Radius.hero,
    paddingTop: 18,
    paddingHorizontal: 20,
    gap: 12,
  },
  field: { gap: 8 },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.control,
    paddingHorizontal: 16,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.text,
  },
});
