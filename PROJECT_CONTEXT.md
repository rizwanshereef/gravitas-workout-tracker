# Project Context Cache — Gravitas (Workout Tracker)

Compact reference of the codebase architecture, Firestore schema, and conventions so future sessions can orient without re-reading the full repository.

## Tech Stack
- **Frontend:** React 19, Vite 8, Tailwind CSS 4 (`@tailwindcss/vite`), Lucide React, Recharts
- **Backend:** Firebase Auth (Email/Password + Google) & Cloud Firestore (`persistentLocalCache` + `persistentMultipleTabManager`)
- **AI:** Google Gemini REST API (`gemini-3-flash-preview` via `VITE_GEMINI_API_KEY`)

## File Map
- `api/coach.js` — Vercel serverless proxy (`POST /api/coach`) reading `process.env.GEMINI_API_KEY` server-side.
- `src/firebase.js` — Exports `app`, `auth`, `db`, `appId` (`__app_id` fallback to `import.meta.env.VITE_APP_ID || 'default-app-id'`).
- `src/data/workoutCatalog.js` — Exports `DEFAULT_WORKOUT_SEQUENCE`, `DEFAULT_STRETCHES`, `DEFAULT_AI_INSIGHTS`, `DEFAULT_TEMPLATES`, `DEFAULT_CATEGORY_EXERCISES`, and combined `DEFAULT_CATALOG`.
- `src/components/AuthScreen.jsx` — Lazy-loaded Email/Password & `GoogleAuthProvider` (`signInWithPopup`) auth screen; creates/backfills `profiles/{uid}` (`name`, `email`, `role`, `createdAt`, `isAmoled`).
- `src/components/AnalyticsCharts.jsx` — Lazy-loaded `recharts` cards: **Weekly Volume** (`BarChart`), **Strength Progress** (Est. 1RM + Max Weight `LineChart`), and **Body Weight Trend** (`LineChart` + inline log form).
- `src/components/WatchView.jsx` — Lazy-loaded `#watch` route UI.
- `src/App.jsx` — Main shell:
  - `ExerciseThumbnail`: lazy-loaded `<img>` with `onError` fallback to `<Dumbbell />`.
  - `ScrollWheel`, `CustomConfetti`, `OnboardingModal`, `TrackerDashboard`, `App` (default export).

## Firestore Schema (`artifacts/{appId}/...`)
- `users/{uid}/workouts/{id}` — `{ template, date, exercises, volume, calories }`
- `users/{uid}/custom_templates/{templateName}` — `{ title, exercises, updatedAt }`
- `users/{uid}/bodyMetrics/{YYYY-MM-DD}` — `{ date, weight, updatedAt }`
- `public/data/profiles/{uid}` — `{ name, email, role, goal, experience, workoutsPerWeek, equipment, routineStyle, routineOrder, setupComplete, isAmoled, aiDisabled, aiCoachDisabled, aiInsightsDisabled, aiUsageCount, aiCoachCalls, aiInsightsCalls, lastAiUsedAt, workoutsLogged, lastWorkoutAt, createdAt }`
- `public/data/settings/ai_config` — `{ enableChatbot, enableInsights }`
- `public/data/catalog/workouts` — `{ workoutSequence, stretches, aiInsights, templates, categoryExercises, updatedAt }` (auto-seeded from `DEFAULT_CATALOG` if missing; admin write-protected in rules)

## Key Behaviors & Conventions
- **Auth (`App`):** Uses `onAuthStateChanged`; only uses `signInWithCustomToken` if `__initial_auth_token` is defined (no `signInAnonymously` overwrite).
- **Dashboard Memoization (`TrackerDashboard`):** `currentPRs`, `heatmapData`, `weeklyVolumeData`, `loggedWeightExercises`, `exerciseProgressionData`, `bodyWeightData`, and `lastExerciseSets` are all `useMemo`-ized.
- **Workout Logging (`Log` Tab):**
  - `handleApplyPicker` auto-fills subsequent incomplete empty sets for `weight`, `reps`, and `duration`.
  - `toggleExerciseCompletion` marks all valid sets complete, checks PRs, and collapses the exercise card.
  - Weight picker includes a `20kg` barbell plate-per-side calculator (`[25, 20, 15, 10, 5, 2.5, 1.25]`).
  - `defaultRestSeconds` presets: `45s`, `60s`, `90s`, `2m`, `3m`.
  - **Save Split** persists `dayExercises` to `custom_templates/{activeTemplate}`.
  - Set rows display `Prev:` ghost data from `lastExerciseSets`.
- **History Tab:** Real-time `onSnapshot` sorted newest-first, with inline **Delete / Cancel** confirmation (`handleDeleteWorkoutLog`).
- **Admin Console:** Role toggle, global AI toggles, per-user **Coach: ON/OFF** (`aiCoachDisabled`) and **Insights: ON/OFF** (`aiInsightsDisabled`), per-user usage stats (`workoutsLogged`, `aiUsageCount`, `aiCoachCalls`, `aiInsightsCalls`, `lastAiUsedAt`), and **Workout Catalog Manager** (`handleAddCatalogExercise` / `handleRemoveCatalogExercise`).

## Environment Variables
- **Client Config (`.env` & Vercel):** `VITE_FIREBASE_API_KEY`, `VITE_FIREBASE_AUTH_DOMAIN`, `VITE_FIREBASE_PROJECT_ID`, `VITE_FIREBASE_STORAGE_BUCKET`, `VITE_FIREBASE_MESSAGING_SENDER_ID`, `VITE_FIREBASE_APP_ID`, `VITE_APP_ID`
- **Server Secret (Vercel):** `GEMINI_API_KEY` (used by `api/coach.js`; `VITE_GEMINI_API_KEY` is only used as a local `import.meta.env.DEV` fallback when running `vite` without `vercel dev`)

## Security Rules Summary
- `users/{userId}/{document=**}`: owner read/write.
- `public/data/profiles/{userId}`: owner or `isAdmin(appId)` read; owner update blocked from changing `['role', 'aiDisabled', 'aiCoachDisabled', 'aiInsightsDisabled']`.
- `public/data/settings/{document=**}` & `public/data/catalog/{document=**}`: authenticated read, `isAdmin(appId)` write.
