# Cyber-deck

An OLED green, dark-mode daily and weekly schedule tracker built for hands-on cybersecurity study, Packet Tracer labs, auditing workflows, and weekend Cyber-Mesh sprints. Pre-loaded with a 21-block weekly schedule starting on **Wednesday**, with full inline editing, a focus timer, drag-and-drop rescheduling, and quick-access desktop widget options.

## Features

- **Today View** — Chronological daily blocks, Wed–Tue day switcher strip with per-day progress bars, search/track/status filters, and a live 90-minute focus session timer with start, pause, reset, and `±15m` controls.
- **Weekly View** — Responsive 7-day board starting on Wednesday (configurable to Monday or Sunday) with drag-and-drop rescheduling between days, inline day dropdowns, track breakdown summary, and one-click week reset.
- **Direct Editing** — Create, edit, and delete tasks directly in the app. Update title, day, block label, start/end times (with `60m` / `90m` / `2h` presets and automatic overlap detection), track category, deliverables, and session notes.
- **Quick-Access Desktop Widget**
  - **Floating Mini-Widget**: Draggable, minimizable in-app OLED widget synced with your timer and daily checkboxes.
  - **Pop-Out Window**: Always-on-top Document Picture-in-Picture window on supported Chromium desktop browsers.
  - **Standalone HTML Export**: Download a single self-contained widget file (`cyber-deck-widget-<day>.html`) to open locally on any desktop.
  - **Installable PWA**: Includes a Web App Manifest, service worker, and offline caching via `vite-plugin-pwa`.
- **OLED Green Theme Controls** — Switch between `subtle`, `standard`, and `vivid` neon accent intensities under Settings.
- **Local-First + Optional Cloud Sync** — Saves immediately to `localStorage` with zero setup. Sign in with Google under **Settings** to sync tasks and preferences across devices via Firebase Auth and Firestore.
- **Exports & Reset** — Export your schedule as Markdown (`.md`) or CSV (`.csv`), uncheck all weekly completions, or restore the default Wednesday-starting schedule.

## Default Weekly Schedule

| Day | Block 1 (09:00–10:30) | Block 2 (11:00–12:30) | Block 3 (14:00–15:30) |
| --- | --- | --- | --- |
| **Wednesday** | TryHackMe Recon Rooms | Network+ & Packet Tracer | Live Passive Audit #1 |
| **Thursday** | Linux/Bash Automation & Bandit | Security+ & Protocol Flow | Outreach & Portfolio Packaging |
| **Friday** | Active Enumeration Lab | Packet Tracer ACLs & Firewalls + Review | Weekly Audit #2 & Weekend Prep |
| **Saturday** *(Cyber-Mesh)* | Sprint 1 — MCP Tool Wrappers | Sprint 2 — OpenCode Agent Routing | Sprint 3 — End-to-End CLI Test |
| **Sunday** *(Cyber-Mesh)* | Sprint 4 — 3-Pane Hacking IDE UI | Sprint 5 — Report & Finding Renderer | Sprint 6 — Deploy & Weekly Reset |
| **Monday** | Linux/Bash Guided Room | Network+ & Packet Tracer | Live Passive Audit #3 |
| **Tuesday** *(Catch-Up / Review)* | Linux/Bash & Bandit Consolidation | Security+ & Packet Tracer | Outreach Follow-Up & Triage Review |

All days, times, labels, and task descriptions can be edited directly in the UI.

## Tech Stack

- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS v4, Lucide icons
- **Typography**: Outfit, DM Sans, JetBrains Mono
- **PWA**: `vite-plugin-pwa` (Workbox service worker + Web App Manifest)
- **Persistence**: Browser `localStorage` by default; optional Firebase Auth & Cloud Firestore
- **Testing**: Node built-in test runner (`node:test`) via `tsx`

## Getting Started

### Prerequisites

- Node.js 20+ (or 22+ recommended)
- npm

### Install & Run Locally

```bash
npm install
npm run dev
```

The dev server starts on `http://localhost:3000`.

### Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server on port 3000 |
| `npm run build` | Build the production bundle and PWA assets into `dist/` |
| `npm run preview` | Preview the production build locally |
| `npm run lint` | Run TypeScript type-checking (`tsc --noEmit`) |
| `npx tsx --test src/utils/schedule.test.ts` | Run unit tests for schedule logic, conflicts, validation, and exports |
| `npx eslint firestore.rules` | Lint Firestore security rules |

## Deploying to Vercel

This repository includes a `vercel.json` configured for Vite SPA hosting and fresh service worker / manifest headers.

### Option 1: GitHub Integration (Recommended)

1. Push this repository to GitHub.
2. Open [Vercel](https://vercel.com/new) and import the repository.
3. Vercel automatically detects `vercel.json` (`npm run build` → `dist/`). No environment variables are required for local-storage usage.
4. Click **Deploy**.

### Option 2: Vercel CLI

```bash
npm install -g vercel
vercel --prod
```

### Enabling Cloud Sync on Your Vercel Domain

If you want cross-device Firestore sync enabled on your deployed site:

1. Open your project in the Firebase Console (`ai-studio-applet-webapp-e72f4`).
2. Go to **Authentication → Settings → Authorized domains** and add your Vercel domain (for example, `your-app.vercel.app` or your custom domain) to fix `auth/unauthorized-domain`.
3. To sign in with **GitHub**, create a GitHub OAuth App with Firebase's callback URL, then enable **GitHub** under **Authentication → Sign-in method** in the Firebase Console using your Client ID and Client Secret.

> **Note:** Review `firestore.rules` before sharing the app broadly or pointing it at a production Firebase project.

## Project Structure

```text
├── public/                 # PWA icons (SVG + 180/192/512 PNGs)
├── src/
│   ├── components/         # TopBar, TodayView, WeeklyView, TaskCard, modals, widget, SettingsView
│   ├── data/               # Default 21-block Wednesday-starting schedule
│   ├── hooks/              # Focus timer, PWA install, online status hooks
│   ├── lib/                # Firebase initialization & Firestore sync helpers
│   ├── types/              # TypeScript interfaces, defaults, schema limits
│   ├── utils/              # Pure schedule logic, conflict detection, exports & unit tests
│   ├── App.tsx             # Root workspace shell and state orchestration
│   ├── index.css           # OLED dark-mode palette and neon intensity tokens
│   └── main.tsx            # React entry point
├── firestore.rules         # Security rules for user-scoped tasks and preferences
├── firebase-blueprint.json # Data schema blueprint
├── security_spec.md        # Security invariants and test payloads
├── vercel.json             # Vercel build, SPA rewrite, and PWA cache headers
└── vite.config.ts          # Vite, Tailwind CSS, and PWA plugin configuration
```

## License

MIT
