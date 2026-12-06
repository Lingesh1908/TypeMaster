# TypeMaster

Progressive typing education platform for **laptop touch typing** and **Android two-thumb mastery**, combining a structured 26-lesson curriculum, tactile Web Audio synthesis, animated robot coaching ("Coach Byte"), adaptive mistake repair, offline-first IndexedDB persistence, Supabase cloud synchronization, PWA installability, and Capacitor Android packaging.

---

## Implemented Features

- **Onboarding & Placement Test**: 5-step onboarding (skill level, device track, daily goal, dark/light theme, sound & haptic tester) plus a live typing placement check that recommends a starting lesson.
- **Dual Learning Paths**:
  - **Laptop & Desktop Touch Typing (15 lessons)**: Posture & orientation, home row (A-S-D-F / J-K-L-;), index extensions (G/H), upper row, lower row, bigrams, opposite-hand Shift, punctuation, numbers & symbols, paragraphs, rhythm control, timed speed sprints, professional writing, TypeScript coding syntax, and Grand Mastery. Includes an interactive ANSI virtual keyboard with finger-zone indicators and F/J homing nubs.
  - **Android & Mobile Thumb Mastery (11 lessons)**: Portrait two-thumb grip, alternating-thumb cadence, center-key accuracy, everyday messaging patterns, quick punctuation, Shift & numeric layers, backspace discipline, predictive-text/autocorrect awareness, glide-friendly flow, real-world sentences, and timed mobile sprint. Uses a dedicated two-thumb ergonomic guide rather than squeezing a desktop keyboard onto phones.
- **Interactive Lesson Engine**: Real keystroke handling, Net WPM (`correctChars / 5 / min`), Raw WPM, keystroke-level Accuracy (tracks corrected mistakes), paste blocking, pause/resume/restart, 0–3 star ratings, deterministic XP rules, and sequential lesson unlocking.
- **Tactile Typing Sound Studio**: Low-latency Web Audio API synthesizer (`mechanical`, `soft`, `classic`) using a single reused `AudioContext` and pre-allocated noise buffer with rapid-typing cooldown throttling, immediate mute cutoff, separate saved profiles for Desktop and Mobile, and Capacitor Android haptics.
- **Rules-Based Adaptive Coach**: Tracks per-key accuracy, response time, and confidence; requires sufficient attempts before marking keys mastered; generates targeted 45-second repair drills for weak keys; modular `CoachingAdvisor` interface ready for an optional AI coaching extension.
- **Gamification & Mini-Games**: Levels, XP curve, 8 unlockable badges, daily missions, streaks, personal bests, and two playable typing mini-games (**Keystroke Cascade** and **Rhythm Pulse Sprint**).
- **Offline-First & Cloud Sync**: Persists progress in IndexedDB (`typemaster-db`) with `localStorage` fallback, caches app shell & assets via `vite-plugin-pwa` Workbox Service Worker, queues unsynced sessions with unique `clientSessionId`, and syncs to Supabase PostgreSQL with deterministic conflict resolution.

---

## Architecture Note

This project runs on **Vite + React 19 + TypeScript (strict) + Tailwind CSS v4 + Express (`server.ts`) + Vercel Serverless Functions (`/api/*`) + Capacitor 7**. Using Vite's static `dist/` output allows the exact same build to deploy to Vercel and bundle natively into the offline-capable Capacitor Android project (`android/`) without server-side SSR export conflicts.

---

## Local Development

```bash
npm install
cp .env.example .env
npm run dev
```

Open `http://localhost:3000`.

### Scripts

- `npm run dev` — Start Express + Vite dev server on port 3000
- `npm run lint` — Run strict TypeScript check (`tsc --noEmit`)
- `npm test` — Run Vitest unit & React Testing Library integration tests
- `npm run build` — Build production web bundle + PWA service worker into `dist/`
- `npm run start` — Serve production `dist/` + `/api/*` endpoints via `tsx server.ts`
- `npm run cap:sync` — Build web bundle and sync assets into `android/`

---

## Supabase Database Setup

TypeMaster works fully in **Guest Mode** when Supabase environment variables are not configured. To enable cloud accounts and cross-device sync:

1. Create a project at [supabase.com](https://supabase.com).
2. Run the SQL migration in `supabase/migrations/001_initial_schema.sql` using the Supabase SQL Editor (creates `profiles`, `lesson_progress`, `practice_sessions`, `skill_stats`, `achievements`, `user_achievements`, `user_settings`, Row Level Security policies, indexes, triggers, and the idempotent `record_practice_session` RPC).
3. Copy your project URL and Anon Key into `.env` (or Vercel Environment Variables):
   ```env
   VITE_SUPABASE_URL=https://your-project.supabase.co
   VITE_SUPABASE_ANON_KEY=your-public-anon-key
   ```
4. **Security**: Never expose `SUPABASE_SERVICE_ROLE_KEY` in client code or `VITE_*` variables. All user-specific tables enforce `auth.uid() = user_id` via Row Level Security.

---

## Deploying to Vercel

1. Push this repository to GitHub.
2. Import the repository in [Vercel](https://vercel.com).
3. Vercel automatically detects `vercel.json` (`buildCommand: "npm run build"`, `outputDirectory: "dist"`).
4. Add `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` under Project Settings -> Environment Variables if using cloud accounts (optional; app still builds and runs in Guest Mode without them).
5. Deploy. Note that Vercel hosts the frontend and `/api/*` serverless functions; **Supabase** hosts the PostgreSQL database.

---

## Building the Android APK (Capacitor)

The native Android project is pre-generated in `android/` with application ID `app.typemaster.mobile` and app name `TypeMaster`.

### Prerequisites (Local Machine / CI)
- Java 17 or 21 JDK (`JAVA_HOME` configured)
- Android Studio + Android SDK Platform & Build Tools (`ANDROID_HOME` configured)

### 1. Sync Web Bundle into Android
```bash
npm run build
npx cap sync android
```

### 2. Build Debug APK (Command Line)
```bash
cd android
./gradlew assembleDebug
```
Output APK path:
`android/app/build/outputs/apk/debug/app-debug.apk`

### 3. Build Signed Release APK
1. Generate a private upload/release keystore (never commit `.jks`/`.keystore` files to Git):
   ```bash
   keytool -genkey -v -keystore typemaster-release.jks -keyalg RSA -keysize 2048 -validity 10000 -alias typemaster
   ```
2. Open `android/` in Android Studio (`npx cap open android`), choose **Build -> Generate Signed Bundle / APK -> APK**, select your keystore, or configure Gradle signing properties via environment variables (`KEYSTORE_FILE`, `KEYSTORE_PASSWORD`, `KEY_ALIAS`, `KEY_PASSWORD`) in `~/.gradle/gradle.properties`.
3. Run:
   ```bash
   cd android
   ./gradlew assembleRelease
   ```
   Output APK path:
   `android/app/build/outputs/apk/release/app-release.apk`

---

## Testing

Run the automated test suite:
```bash
npm run lint
npm test
```

Test coverage includes:
- Net WPM, Raw WPM, and keystroke-preserving Accuracy (`src/__tests__/typingEngine.test.ts`)
- Lesson pass criteria, sequential unlock rules, XP calculation, stars, and streak updates
- Adaptive key mastery, targeted repair drill generation, audio mute enforcement, IndexedDB persistence, and sync conflict resolution (`src/__tests__/syncAndAdaptive.test.ts`)
- Full UI navigation & interactive lesson completion flow (`src/__tests__/appFlow.test.tsx`)

---

## Troubleshooting & Known Limitations

- **APK Build in Cloud Containers**: If `java` or `ANDROID_HOME` is unavailable in a headless build container, run `./gradlew assembleDebug` locally with Android Studio installed or via a GitHub Actions workflow with `actions/setup-java` + `android-actions/setup-android`.
- **Browser Audio Autoplay Policy**: Browsers suspend `AudioContext` until the first user click/keypress; TypeMaster unlocks audio automatically on the first keystroke or sound preview click.
- **Mobile Third-Party Keyboards**: Android keyboards (Gboard, SwiftKey, etc.) handle autocorrect and glide prediction inside the OS IME; TypeMaster cannot inspect third-party keyboard internals and measures characters delivered into the exercise input field.
- **Local Guest Data**: Guest progress lives in browser IndexedDB / app storage. Clearing site data or uninstalling before syncing or exporting a JSON backup will erase local records.
