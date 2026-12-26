# Metabolic Tech

**Personalized metabolic modeling, nutrition tracking, hydration cadence, and daily health analytics.**

[![Live App](https://img.shields.io/badge/Live_App-metabolic--tech.vercel.app-0F766E?style=flat-square&logo=vercel)](https://metabolic-tech.vercel.app/)
[![React](https://img.shields.io/badge/React-19-149ECA?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white)](https://tailwindcss.com/)
[![Supabase](https://img.shields.io/badge/Supabase-PostgreSQL_%2B_RLS-3ECF8E?style=flat-square&logo=supabase&logoColor=white)](https://supabase.com/)
[![Vercel](https://img.shields.io/badge/Hosted_on-Vercel-000000?style=flat-square&logo=vercel&logoColor=white)](https://vercel.com/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue?style=flat-square)](LICENSE)

---

## Overview

**Metabolic Tech** is a full-stack personal health and nutrition platform designed to turn daily biometric and dietary inputs into clear, clinically grounded targets. It unifies energy expenditure modeling, natural-language meal logging, smart hydration reminders, body-mass trend analytics, and time-aware daily coaching in a fast, privacy-focused web application.

Whether used as an everyday wellness companion (**Simple Mode**) or a detailed analytical tracker (**Expert Mode**), Metabolic Tech works seamlessly with cloud synchronization via Supabase or standalone in local browser storage.

---

## Core Capabilities

| Module | What It Delivers |
| --- | --- |
| **Metabolic & Target Engine** | Computes Mifflin-St Jeor BMR, MET activity-scaled TDEE, BMI and classification, sex-aware clinical calorie floors (`1,200` / `1,500 kcal`), Devine adjusted body-weight protein scaling (`BMI > 27.5`), macro partitioning, hydration targets (`1,500–4,500 mL`), and fiber, sodium, and potassium benchmarks. |
| **Natural Language Meal Logger** | Parses compound meal descriptions into calories, protein, carbs, fats, sodium, potassium, and fiber via server-side Gemini AI with automatic USDA FoodData Central fallback estimation and inline meal editing. |
| **Daily Summary & Macro Timeline** | Timezone-safe daily, weekly, and monthly views displaying real-time progress toward energy and nutrient goals alongside balanced safety thresholds. |
| **Hydration Tracking & Smart Reminders** | Interactive cup logger, configurable waking window and reminder intervals (`60 / 90 / 120 min`), rate-limited Web Audio chime and browser notifications, snooze control, and a 7-day consistency chart. |
| **Weight, Activity & Screen Exposure** | Calendar-scaled weight trend chart with net delta and weekly rate (`kg/wk`), automatic profile weight syncing, weight-scaled step calorie burn, and an opt-in visible-tab screen timer with automatic midnight rollover. |
| **Daily Health Advisor** | Time-of-day aware daily alignment score, prioritized insights, actionable recommendations, and routine planning powered by optional AI or deterministic clinical rules. |
| **User Experience & Governance** | Instant **Simple / Expert** terminology toggle, **Dark / Light** themes, built-in Support ticketing workflow, role-protected Admin Console, and one-click JSON data export for full user data ownership. |

---

## Architecture & Security

- **Client Application:** React 19 + TypeScript single-page application bundled with Vite 6 and styled with Tailwind CSS v4. Code-split vendor chunks keep initial loads lean.
- **Serverless API Layer:** Vercel Serverless Functions (`api/health.ts`, `api/nutrition/parse.ts`, `api/health-analyzer.ts`) handle optional AI requests with strict timeouts and automatic deterministic fallback. An Express server (`server.ts`) mirrors the same routes for local development. All API keys remain strictly server-side.
- **Authentication & Database:** Supabase Auth and PostgreSQL enforce **Row Level Security (RLS)** policies so each user can access only their own records and client-side privilege escalation is blocked. When cloud credentials are not configured, the application runs locally using browser storage.

---

## Quick Start

Requires **Node.js 20+** and **npm**. All environment variables are optional — the app works out of the box with local browser storage and built-in USDA/clinical estimators.

```bash
git clone https://github.com/MARYE-AGEGN/Metabolic-Tech.git
cd Metabolic-Tech
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Technical Reference

<details>
<summary><strong>Project Structure</strong></summary>

```text
├── api/                         # Vercel serverless API routes
│   ├── health.ts                # Runtime & Gemini configuration health check
│   ├── health-analyzer.ts       # Daily alignment advisor endpoint
│   └── nutrition/
│       └── parse.ts             # Natural-language meal parsing endpoint
├── src/
│   ├── components/              # Feature modules & UI views
│   │   ├── AcuityTracker.tsx    # Steps & screen exposure tracking
│   │   ├── AdminConsole.tsx     # Role-protected support & admin console
│   │   ├── AuthScreen.tsx       # Sign-in / sign-up & sample data preview
│   │   ├── DailyGoalSummary.tsx # Daily calorie & macro progress summary
│   │   ├── HydrationChart.tsx   # 7-day hydration consistency chart
│   │   ├── MacroTimeline.tsx    # Daily, weekly & monthly meal timeline
│   │   ├── MetabolicAnalyzer.tsx# Daily health alignment advisor UI
│   │   ├── NutritionParser.tsx  # Natural-language meal logger
│   │   ├── OnboardingForm.tsx   # Biometric profile & goal onboarding
│   │   ├── WaterCup.tsx         # Interactive cup tracker & reminders
│   │   └── WeightChart.tsx      # Calendar-scaled weight trend chart
│   ├── lib/                     # Core domain logic & services
│   │   ├── audio.ts             # Rate-limited Web Audio chime utility
│   │   ├── dates.ts             # Timezone-safe local date helpers
│   │   ├── metabolic.ts         # BMR/TDEE, macro, hydration & BMI engine
│   │   ├── nutritionFallback.ts # USDA estimator & clinical rule engine
│   │   ├── storage.ts           # Supabase + local browser persistence layer
│   │   └── supabase.ts          # Supabase client initialization
│   ├── App.tsx                  # Application shell & navigation
│   ├── index.css                # Tailwind v4 design tokens & animations
│   ├── main.tsx                 # React entry point
│   └── types.ts                 # Shared TypeScript interfaces
├── supabase/
│   └── schema.sql               # PostgreSQL schema, RLS policies & triggers
├── server.ts                    # Express + Vite local development server
├── vercel.json                  # Vercel build, routing & function config
└── vite.config.ts               # Vite bundling, chunks & env definitions
```

</details>

<details>
<summary><strong>Environment Variables &amp; Scripts</strong></summary>

Copy `.env.example` to `.env.local` for local development, or configure variables under **Vercel → Project Settings → Environment Variables**.

| Variable | Scope | Description |
| --- | --- | --- |
| `VITE_SUPABASE_URL` | Client | Supabase project URL (also accepts `NEXT_PUBLIC_SUPABASE_URL` or `SUPABASE_URL`) |
| `VITE_SUPABASE_ANON_KEY` | Client | Supabase anon/publishable key (also accepts `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, or `SUPABASE_ANON_KEY`) |
| `GEMINI_API_KEY` | Server | Optional Google Gemini API key for AI meal parsing and daily advisor insights |
| `GEMINI_MODEL` | Server | Optional Gemini model identifier (defaults to `gemini-flash-latest`) |
| `VITE_ADMIN_EMAILS` | Client | Optional comma-separated list of email addresses granted Admin Console UI access |

> **Security Note:** Never commit `.env.local` or place real API keys in `.env.example`.

| Command | Description |
| --- | --- |
| `npm run dev` | Start the local Express + Vite development server on port `3000` |
| `npm run lint` | Run TypeScript type checking (`tsc --noEmit`) |
| `npm run build` | Build the production frontend (`dist/`) and server bundle (`dist/server.cjs`) |
| `npm start` | Start the compiled production Express server |
| `npm run clean` | Remove generated build artifacts (`dist/`) |

</details>

<details>
<summary><strong>Production Deployment (Vercel + Supabase)</strong></summary>

1. **Import Repository:** Connect the repository in **Vercel** — build settings, SPA rewrites, and serverless timeouts are automatically read from [vercel.json](vercel.json).
2. **Connect Supabase:** Link your Supabase project via **Vercel Integrations** (or set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` manually).
3. **Provision Database:** Execute [supabase/schema.sql](supabase/schema.sql) in your Supabase **SQL Editor** to create tables, Row Level Security policies, and the signup trigger.
4. **Configure Auth URLs:** In Supabase under **Authentication → URL Configuration**, set **Site URL** (and Redirect URLs) to your deployed Vercel domain.
5. **Enable AI (Optional):** Add `GEMINI_API_KEY` in Vercel Environment Variables and trigger a redeploy.

</details>

---

## Health Disclaimer

Metabolic Tech provides informational wellness estimates based on established nutritional formulas (Mifflin-St Jeor, Devine ideal/adjusted body weight, and USDA FoodData Central references). It is intended for educational and self-tracking purposes only and is **not** a substitute for professional medical advice, diagnosis, or treatment.

---

## License

Distributed under the **MIT License**. Copyright © 2026 **Marye Agegn**. See [LICENSE](LICENSE) for full terms.
