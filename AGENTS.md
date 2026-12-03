This is an Expo/React Native mobile application. Prioritize mobile-first patterns, performance, and cross-platform compatibility.

## Expo has changed — do not trust your training data

Expo ships breaking changes every SDK release. APIs you remember are likely renamed, moved, or removed. Before writing any code that touches an Expo, EAS, or React Native API:

1. Read the major version of the `expo` package in `package.json`.
2. Fetch the matching versioned docs: `https://docs.expo.dev/versions/v<major>.0.0/`
3. For anything else, fetch https://docs.expo.dev/llms.txt — an index of all Expo docs with corrections to common LLM misconceptions. Follow its links to the specific page you need; never answer from memory.

## Commands

Use `bunx` instead of `npx` if the project uses bun (`bun.lock` present).

```bash
npx expo install <package>  # ALWAYS use instead of npm/yarn/pnpm/bun add — resolves SDK-compatible versions
npx expo start              # start the dev server
npx expo lint               # lint
npx tsc --noEmit            # typecheck
npx expo-doctor             # diagnose dependency and config issues
npx expo install --fix      # fix incompatible package versions
```

Run lint and typecheck before declaring any task done.

## Git Commits

Every agent that adds or changes code MUST commit that work before declaring the task done. This is standing permission to commit; it does not cover push.

- Commit only after lint and typecheck pass.
- Use semantic (Conventional Commits) format: `<type>(<scope>): <summary>`
  - `type`: `feat`, `fix`, `refactor`, `perf`, `style`, `docs`, `test`, `build`, `ci`, `chore`
  - `scope`: the feature or area touched, e.g. `login`, `periode`, `dashboard`
- Write the summary and body in **Bahasa Indonesia**. Keep `type` and `scope` as above.
- Summary: short, lowercase, no trailing period, says what changed (`tambah`, `perbaiki`, `ubah`, `hapus`).
- Body: required. Explain clearly what changed and why.
- One logical change per commit. Stage only the files you changed for the task, never unrelated edits or secrets such as `.env.local`.
- Never commit directly to `main`; create a branch first.

Example:

```
feat(login): tambah pengaturan alamat server

- Pengguna bisa mengganti alamat server dari halaman login.
- Default tetap mengikuti EXPO_PUBLIC_API_URL.
```

## Navigation & Routing

- Use **Expo Router** for all navigation. Routes live in `src/app/` — every file there is a screen, `_layout.tsx` files define navigators. Keep non-route code (components, hooks, utils) outside `src/app/`.
- Import `Link`, `router`, and `useLocalSearchParams` from `expo-router`.
- Docs: https://docs.expo.dev/router/introduction.md

## Tampilan Angka

Setiap nilai desimal yang tampil di view maksimal 2 digit di belakang koma.

- Format angka lewat helper di `src/lib/format.ts` (`formatNumber`, `percent`, `compactPercent`, `points`, `deviation`, `fileSize`). Jangan menampilkan angka mentah, `toFixed`, atau `toLocaleString` langsung di komponen.
- Kolom input angka desimal juga hanya menerima 2 digit di belakang koma.
- Aturan ini hanya untuk tampilan dan input. Nilai dari server tidak dibulatkan sebelum dihitung atau dikirim kembali.

## Building with EAS

Use EAS to build, sign, and submit the app in the cloud (`eas build`, `eas submit`) and to ship over-the-air updates (`eas update`) — no local Xcode or Android Studio required. Run EAS CLI as `bunx eas-cli <command>` in Bun projects, or `npx eas-cli@latest <command>` otherwise; substitute that for bare `eas` in docs examples.
Docs: https://docs.expo.dev/eas/index.md

## Rules

- If `ios/` and `android/` directories do not exist, they are generated (Continuous Native Generation). Never create or edit them by hand — configure native behavior in `app.json` and config plugins.
- Expo Go only includes its bundled native modules. After adding a library with native code, the app needs a development build: `npx expo run:ios|android` locally, or `eas build --profile development`.
- Prefer recommended Expo modules over third-party libraries, and check your available skills before adding dependencies. Docs: https://docs.expo.dev/versions/latest/index.md
