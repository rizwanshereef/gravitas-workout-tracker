# Gravitas — Fitness & Progressive Overload Tracker

A React + Vite + Firebase workout tracking application built for logging progressive overload, tracking strength & body-weight trends, and coaching workouts with Gemini AI.

## Features

- **Authentication:** Email/Password sign-in & sign-up plus **Continue with Google** (`GoogleAuthProvider`), with persistent sessions and automatic Firestore profile creation.
- **Dashboard & Analytics:**
  - **90-Day Consistency Heatmap**, **Weekly Streak**, **72h Muscle Fatigue Visualizer**, and **Top PRs**.
  - **Weekly Volume (`BarChart`)**, **Strength Progress / Est. 1RM (`LineChart`)**, and **Body Weight Trend (`LineChart`)** powered by `recharts` (lazy-loaded).
  - **Recovery Alert** when weekly volume spikes >20% week-over-week.
- **Workout Logger:**
  - Pre-built & Firestore-backed workout splits (`Push`, `Pull`, `Legs`, `Chest`, `Back`, `Shoulders`, `Arms`, `Upper`, `Lower`, `Full Body`, `Cardio`, `Custom`) with **Save Split** for custom templates.
  - **Last Session Ghost Data** (`Prev: X kg × Y reps`), auto-fill for subsequent incomplete sets, **Complete Exercise** toggle, and drag-to-reorder exercises.
  - **Scroll-wheel Picker** with **Total Weight / Single Weight (×2)** toggle and a **20 kg Barbell Plate Calculator**.
  - **Auto-Rest Timer** with configurable presets (`45s`, `60s`, `90s`, `2m`, `3m`) and sound/vibration alerts.
- **History:** Real-time Firestore workout log with volume totals and inline delete confirmation.
- **AI Fitness Coach & Generator:** Context-aware Gemini coaching chat and tailored workout generator.
- **Watch View (`#watch`):** Compact high-contrast set logger.
- **Admin Console:** Role management, global and per-user **AI Coach** / **AI Insights** toggles, per-user AI & workout usage tracking, and a live **Workout Catalog Manager** backed by Firestore.

## Tech Stack

- **Frontend:** React 19, Vite 8, Tailwind CSS 4, Lucide Icons, Recharts
- **Backend / Database:** Firebase Authentication & Cloud Firestore (with `persistentLocalCache` + `persistentMultipleTabManager` for offline support)
- **AI:** Google Gemini API

## Project Structure

```text
api/
└── coach.js                        # Vercel serverless proxy for Gemini API (keeps GEMINI_API_KEY secret)
src/
├── App.jsx                         # Main application shell, Dashboard, Logger, History, Profile, Admin
├── firebase.js                     # Firebase initialization, Auth, Firestore offline cache, appId
├── data/
│   └── workoutCatalog.js           # Default/fallback catalog (templates, exercises, stretches, insights)
└── components/
    ├── AuthScreen.jsx              # Lazy-loaded Email/Password & Google Sign-In screen
    ├── AnalyticsCharts.jsx         # Lazy-loaded Recharts Volume, 1RM, and Body Weight charts
    ├── GravitasLogo.jsx            # Gravitas SVG icon & mark components
    └── WatchView.jsx               # Lazy-loaded compact #watch view
```

## Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   Create a `.env` file in the project root for local development:
   ```env
   VITE_FIREBASE_API_KEY=your_api_key
   VITE_FIREBASE_AUTH_DOMAIN=your_project.firebaseapp.com
   VITE_FIREBASE_PROJECT_ID=your_project_id
   VITE_FIREBASE_STORAGE_BUCKET=your_project.appspot.com
   VITE_FIREBASE_MESSAGING_SENDER_ID=your_sender_id
   VITE_FIREBASE_APP_ID=your_firebase_app_id
   VITE_APP_ID=overload-tracker
   # Optional for local `npm run dev` only (do NOT set VITE_GEMINI_API_KEY in Vercel production):
   VITE_GEMINI_API_KEY=your_gemini_api_key
   ```

   **Vercel Production Deployment:**
   - Add `VITE_FIREBASE_*` and `VITE_APP_ID` as standard Environment Variables.
   - Add **`GEMINI_API_KEY`** (without `VITE_`) as a **Vercel Secret / Sensitive Environment Variable**—[`/api/coach.js`](api/coach.js) proxies Gemini requests server-side so the key is never exposed to the browser.

3. **Firebase Console setup:**
   - Enable **Email/Password** and **Google** under **Authentication → Sign-in method**.
   - Publish Firestore security rules covering `users/{userId}`, `public/data/profiles/{userId}`, `public/data/settings`, and `public/data/catalog`.

4. **Run the development server:**
   ```bash
   npm run dev
   ```

## Scripts

- `npm run dev` — Start the Vite dev server
- `npm run build` — Build for production
- `npm run preview` — Preview the production build
- `npm run lint` — Run Oxlint
