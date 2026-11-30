# Build APK Galangan Mobile (siap install)

Panduan membuat APK **release** yang dipasang langsung di HP dan berjalan tanpa Metro atau laptop.

| Cara | Kapan dipakai | Tanda tangan APK |
| --- | --- | --- |
| [A. EAS Build (cloud)](#a-eas-build-cloud-disarankan) | APK yang dibagikan ke pengguna | Keystore milik project, disimpan di EAS |
| [B. Gradle lokal](#b-build-lokal-dengan-gradle-windows) | Uji coba cepat di perangkat sendiri | Debug keystore (tidak untuk distribusi resmi) |

## Sebelum build

1. Jalankan pemeriksaan dari folder project:

   ```powershell
   npm ci
   npx tsc --noEmit
   npx expo lint
   npx expo-doctor
   ```

2. Tentukan alamat server. `EXPO_PUBLIC_API_URL` **tertanam di APK saat build** sebagai alamat default. Pengguna tetap bisa menggantinya lewat **Pengaturan server** di halaman login atau **Ubah alamat server** di halaman Profil.
   - Isi tanpa `/api/v1`, contoh `http://192.168.1.18:8000`.
   - Alamat IP LAN hanya bisa diakses dari jaringan Wi-Fi yang sama. Untuk pengguna di luar jaringan, pakai server yang bisa diakses publik (sebaiknya HTTPS).
3. Untuk rilis baru, naikkan `expo.version` di `app.json` (misalnya `1.0.0` menjadi `1.0.1`).

## A. EAS Build (cloud), disarankan

Tidak perlu Android Studio. Perlu akun Expo.

### Cara cepat: jalankan skrip

Klik dua kali `scripts\build-apk-cloud.bat`, atau dari folder project:

```powershell
.\scripts\build-apk-cloud.bat
```

Skrip menjalankan typecheck dan lint, mengecek login, menanyakan alamat server (Enter untuk memakai nilai `.env.local`), menyimpannya di EAS, lalu memulai build. Setelah selesai, lanjut ke langkah [Install](#4-install). Langkah 1–3 di bawah adalah versi manualnya.

### 1. Profil `preview` di `eas.json`

Sudah tersedia. `buildType: "apk"` wajib dipertahankan, karena tanpa itu EAS bisa menghasilkan AAB yang tidak bisa dipasang langsung di HP.

### 2. Login dan set alamat server

`.env.local` hanya berlaku di komputer ini dan **tidak dipakai build cloud**. Simpan variabelnya di EAS:

```powershell
npx eas-cli@latest login
npx eas-cli@latest env:set --name EXPO_PUBLIC_API_URL --value http://192.168.1.18:8000 --environment preview --visibility plaintext
```

Ganti nilainya dengan alamat server yang dipakai pengguna. Kalau langkah ini dilewati, default APK menjadi `http://10.0.2.2:8000` (hanya berlaku di emulator).

### 3. Build

```powershell
npx eas-cli@latest build --platform android --profile preview
```

Jika diminta membuat Android keystore pada build pertama, pilih **Yes**. Jangan ganti keystore setelah APK dibagikan, karena update tidak akan bisa dipasang menimpa versi lama.

### 4. Install

- Buka link hasil build di HP, unduh APK, lalu install. Izinkan **Install aplikasi tidak dikenal** jika diminta.
- Atau unduh APK ke laptop dan pasang lewat USB:

  ```powershell
  adb install -r path\ke\file.apk
  ```

## B. Build lokal dengan Gradle (Windows)

Perlu JDK 17, Android Studio/SDK, serta `ANDROID_HOME` dan `JAVA_HOME` (lihat [README](../README.md)).

`eas build --local` tidak didukung di Windows, jadi cara lokal memakai Gradle langsung.

### 1. Pastikan alamat server di `.env.local`

```
EXPO_PUBLIC_API_URL=http://192.168.1.18:8000
```

### 2. Buat ulang folder native

```powershell
npx expo prebuild --platform android --clean
```

`--clean` menghapus folder `android/` lalu membuatnya lagi dari `app.json`. Edit manual di dalamnya akan hilang.

### 3. Build APK release

```powershell
cd android
.\gradlew.bat app:assembleRelease
cd ..
```

Hasilnya:

```
android\app\build\outputs\apk\release\app-release.apk
```

Agar build lebih cepat dan APK lebih kecil, batasi ke arsitektur HP Android modern (tidak jalan di emulator x86 atau HP 32-bit):

```powershell
.\gradlew.bat app:assembleRelease -PreactNativeArchitectures=arm64-v8a
```

### 4. Install

```powershell
adb devices
adb install -r android\app\build\outputs\apk\release\app-release.apk
```

Atau salin file APK ke HP dan buka dari file manager.

> **Catatan keamanan:** APK ini ditandatangani dengan debug keystore bawaan template. Pakai hanya untuk uji coba. Untuk dibagikan ke pengguna, gunakan cara A.

## Memastikan ini bukan development build

Buka aplikasi dengan Metro mati dan kabel dicabut. APK release langsung menampilkan halaman login, tanpa layar pemilihan server development.

## Masalah umum

| Gejala | Penyebab dan solusi |
| --- | --- |
| `INSTALL_FAILED_UPDATE_INCOMPATIBLE` / "Aplikasi tidak terpasang" | Versi terpasang ditandatangani keystore lain. Uninstall dulu: `adb uninstall com.tryindrahatmojo.galanganmobile` (data login dan pengaturan server ikut terhapus). |
| "Tidak dapat terhubung ke server" | Cek alamat di **Pengaturan server**. HP harus satu jaringan, server dijalankan dengan `php artisan serve --host=0.0.0.0`, dan firewall Windows mengizinkan port 8000. |
| Alamat default masih yang lama | Alamat tertanam saat build, jadi build ulang. Alamat yang pernah disimpan pengguna di aplikasi tetap diutamakan; pilih **Gunakan alamat bawaan** lalu **Simpan**. |
| `ninja: error: mkdir(...): No such file or directory` | Ninja bawaan Android SDK tidak mendukung path panjang. Ganti `%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin\ninja.exe` dengan Ninja 1.12 atau lebih baru (simpan cadangan file lama). |

## Referensi

- [Build APK dengan EAS](https://docs.expo.dev/build-reference/apk/)
- [Environment variables di EAS](https://docs.expo.dev/eas/environment-variables/)
- [Build release lokal](https://docs.expo.dev/guides/local-app-production/)
- [Batasan `eas build --local`](https://docs.expo.dev/build-reference/local-builds/)
