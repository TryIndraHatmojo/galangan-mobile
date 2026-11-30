import * as Device from 'expo-device';
import { StatusBar } from 'expo-status-bar';
import { Eye, EyeOff, Server, Ship } from 'lucide-react-native';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  type TextInputProps,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { ServerSheet } from '@/components/server-sheet';
import { Button } from '@/components/ui/button';
import { AppText } from '@/components/ui/text';
import { Colors, Fonts, Radius } from '@/constants/theme';
import { ApiError } from '@/lib/api';
import { useAuth } from '@/providers/auth';

function Field({ label, secureTextEntry, ...props }: TextInputProps & { label: string }) {
  const [revealed, setRevealed] = useState(false);
  const Icon = revealed ? EyeOff : Eye;

  return (
    <View style={styles.field}>
      <AppText weight="semibold">{label}</AppText>
      <View>
        <TextInput
          {...props}
          secureTextEntry={secureTextEntry && !revealed}
          accessibilityLabel={label}
          placeholderTextColor={Colors.textSubtle}
          autoCorrect={false}
          style={[styles.input, secureTextEntry && styles.inputSecure]}
        />
        {secureTextEntry && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={revealed ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'}
            onPress={() => setRevealed(!revealed)}
            style={styles.reveal}>
            <Icon size={20} color={Colors.textMuted} />
          </Pressable>
        )}
      </View>
    </View>
  );
}

export default function LoginScreen() {
  const { signIn } = useAuth();
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [needsCode, setNeedsCode] = useState(false);
  const [useRecovery, setUseRecovery] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [serverOpen, setServerOpen] = useState(false);

  // A pending two-factor step or error belongs to the previous server.
  const resetAttempt = () => {
    setNeedsCode(false);
    setUseRecovery(false);
    setCode('');
    setError(null);
  };

  const submit = async () => {
    if (busy) return;
    if (!email.trim() || !password) {
      setError('Isi email dan kata sandi.');
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await signIn({
        email: email.trim(),
        password,
        device_name: Device.modelName ?? 'Galangan Mobile',
        ...(needsCode && code && (useRecovery ? { recovery_code: code.trim() } : { code: code.trim() })),
      });
    } catch (caught) {
      const apiError = caught instanceof ApiError ? caught : null;
      if (apiError?.errors.code || apiError?.errors.recovery_code) {
        // The first answer only asks for the code; it is not a mistake yet.
        setError(needsCode ? apiError.message : null);
        setNeedsCode(true);
      } else if (apiError?.status === 422 && apiError.errors.email) {
        setError('Email atau kata sandi salah.');
      } else {
        setError(apiError?.message ?? 'Gagal masuk. Coba lagi.');
      }
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="padding" style={styles.screen}>
      <StatusBar style="light" />
      <ScrollView keyboardShouldPersistTaps="handled" bounces={false}>
        <View style={[styles.hero, { paddingTop: insets.top + 32 }]}>
          <View style={styles.logo}>
            <Ship size={30} color={Colors.mint} />
          </View>
          <AppText weight="semibold" color={Colors.mintLight} style={styles.eyebrow}>
            Monitoring Galangan
          </AppText>
          <AppText size={27} weight="bold" color={Colors.surface} accessibilityRole="header">
            Catat realisasi progres langsung dari lapangan
          </AppText>
        </View>

        <View style={[styles.form, { paddingBottom: insets.bottom + 24 }]}>
          <Field
            label="Email"
            value={email}
            onChangeText={setEmail}
            placeholder="pengawas@galangan.id"
            keyboardType="email-address"
            autoCapitalize="none"
            autoComplete="email"
            textContentType="username"
          />
          <Field
            label="Kata sandi"
            value={password}
            onChangeText={setPassword}
            secureTextEntry
            autoCapitalize="none"
            autoComplete="current-password"
            textContentType="password"
            returnKeyType="go"
            onSubmitEditing={submit}
          />

          {needsCode && (
            <View style={styles.field}>
              <Field
                label={useRecovery ? 'Kode pemulihan' : 'Kode autentikasi dua faktor'}
                value={code}
                onChangeText={setCode}
                keyboardType={useRecovery ? 'default' : 'number-pad'}
                autoCapitalize="none"
                autoComplete="one-time-code"
                autoFocus
                onSubmitEditing={submit}
              />
              <Pressable
                accessibilityRole="button"
                hitSlop={8}
                onPress={() => {
                  setUseRecovery(!useRecovery);
                  setCode('');
                  setError(null);
                }}>
                <AppText weight="semibold" color={Colors.primary}>
                  {useRecovery ? 'Gunakan kode autentikator' : 'Gunakan kode pemulihan'}
                </AppText>
              </Pressable>
            </View>
          )}

          {error && (
            <View style={styles.error} accessibilityLiveRegion="polite">
              <AppText color={Colors.dangerText}>{error}</AppText>
            </View>
          )}

          <Button title="Masuk" onPress={submit} loading={busy} />

          <Pressable
            accessibilityRole="button"
            disabled={busy}
            onPress={() => setServerOpen(true)}
            style={styles.server}>
            <Server size={16} color={Colors.primary} />
            <AppText weight="semibold" color={Colors.primary}>
              Pengaturan server
            </AppText>
          </Pressable>
        </View>
      </ScrollView>

      {serverOpen && <ServerSheet onClose={() => setServerOpen(false)} onSaved={resetAttempt} />}
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, backgroundColor: Colors.background },
  hero: {
    backgroundColor: Colors.navy900,
    paddingHorizontal: 24,
    paddingBottom: 40,
    borderBottomLeftRadius: 28,
    borderBottomRightRadius: 28,
    gap: 8,
  },
  logo: {
    width: 56,
    height: 56,
    borderRadius: Radius.control,
    backgroundColor: Colors.navyTile,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 18,
  },
  eyebrow: { letterSpacing: 0.8 },
  form: { padding: 24, paddingTop: 32, gap: 18 },
  field: { gap: 8 },
  input: {
    height: 52,
    borderWidth: 1,
    borderColor: Colors.borderStrong,
    borderRadius: Radius.control,
    backgroundColor: Colors.surface,
    paddingHorizontal: 16,
    fontFamily: Fonts.regular,
    fontSize: 16,
    color: Colors.text,
  },
  inputSecure: { paddingRight: 52 },
  reveal: {
    position: 'absolute',
    right: 0,
    top: 0,
    bottom: 0,
    width: 52,
    alignItems: 'center',
    justifyContent: 'center',
  },
  server: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    minHeight: 44,
  },
  error: { backgroundColor: Colors.dangerBg, borderRadius: Radius.chip, padding: 12 },
});
