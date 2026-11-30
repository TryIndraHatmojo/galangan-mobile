# Galangan Mobile

Aplikasi mobile untuk mencatat realisasi progres proyek galangan, dibuat dengan Expo SDK 58, Expo Router, TypeScript, dan Expo Development Build. Halaman awal ada di `src/app/(tabs)/index.tsx`. Ubah `expo.android.package` di `app.json` sebelum rilis jika aplikasi akan menggunakan identitas paket lain.

## Build pertama di Windows

1. Pasang Node.js 24 LTS, JDK 17, dan Android Studio. Di SDK Manager, pasang Android SDK Platform 37 (API 37.0) dan Android SDK Platform-Tools. Set `ANDROID_HOME` ke lokasi SDK (biasanya `%LOCALAPPDATA%\Android\Sdk`), tambahkan `%ANDROID_HOME%\platform-tools` ke user Path, lalu buka ulang PowerShell. Set `JAVA_HOME` ke folder instalasi JDK 17 bila ada lebih dari satu versi Java.
2. Di HP Android, buka **Pengaturan > Tentang ponsel > Informasi perangkat lunak** dan ketuk **Nomor bentukan** tujuh kali. Aktifkan **USB debugging** dari **Opsi pengembang**, sambungkan kabel data, dan izinkan debugging saat diminta.
3. Dari folder project, jalankan:

   ```powershell
   node -v
   java -version
   adb devices
   npm ci
   npm run android
   ```

   `adb devices` harus menampilkan status `device`. Jika tertulis `unauthorized`, buka kunci HP dan terima prompt. `npm run android` menjalankan Expo CLI untuk menghasilkan proyek native jika belum ada, mengompilasi dengan Gradle, memasang development build ke perangkat, lalu menjalankan Metro.

## Coding harian

Setelah development build terpasang, jalankan `npm start` dan buka aplikasi **Galangan Mobile**. Scan QR jika HP dan laptop berada di jaringan yang sama. Untuk koneksi Metro lewat USB, jalankan `adb reverse tcp:8081 tcp:8081` lalu `npm start -- --localhost --port 8081` dan tekan `a` dengan HP tetap terhubung. Perubahan TypeScript, JavaScript, dan UI biasa muncul lewat Metro. Jalankan lagi `npm run android` saat menambah modul native. Jika pengaturan native di `app.json` berubah, jalankan `npx expo prebuild --platform android --clean` sebelum build untuk menerapkan perubahan ke folder Android yang dihasilkan. Perintah `--clean` membuat ulang folder native dan menghapus edit manual di dalamnya.

## Build di cloud dengan EAS

Jalankan dari folder project:

```powershell
npm ci
npx eas-cli@latest login
npx eas-cli@latest build --platform android --profile development
```

Saat pertama kali, ikuti prompt untuk menautkan project ke akun Expo dan menyiapkan keystore Android. Pasang APK dari halaman build ke HP, lalu jalankan `npm start` di laptop. Untuk debugging melalui Wi-Fi, gunakan jaringan yang sama atau jalankan `npm start -- --tunnel` jika jaringan lokal memblokir koneksi.

Panduan resmi [build lokal Expo](https://docs.expo.dev/guides/local-app-development/) dan [EAS Build](https://docs.expo.dev/build/setup/).

Untuk membuat APK yang siap dipasang, ikuti [panduan build APK](docs/BUILD-APK.md).
