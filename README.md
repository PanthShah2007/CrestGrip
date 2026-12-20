# CrestGrip

**CrestGrip** is a full-stack, hand-gesture-controlled 2D physics Hill Climb Racing web game built with **React**, **TypeScript**, **Tailwind CSS**, **MediaPipe Hand Tracking**, **Web Audio API**, **Express**, and **MongoDB** (with automatic in-memory fallback).

> **Created by [Panth Shah](https://github.com/PanthShah2007)**

---

## Features

- **Real-Time Hand Gesture Controls** — Powered by `@mediapipe/tasks-vision` right in the browser with a live corner webcam preview:
  - Open Palm → **Gas**
  - Closed Fist → **Brake / Reverse**
  - Peace Sign (2 fingers) → **Boost**
  - Wrist Tilt → **Mid-Air Balance & Flips**
- **Full Keyboard & Touch Support** — Play seamlessly with `A/D` or `←/→` (Brake/Gas), `Space`/`Shift` (Boost), `Q/E` or `W/S` (Air Tilt), `P`/`Esc` (Pause), `R` (Restart), and `M` (Mute), plus on-screen pedals.
- **28 Distinct Vehicles** — Realistic metallic bodywork, tinted glass, coil-over shocks, brake calipers, and multi-spoke alloy wheels across 8 body styles (`Jeep`, `Buggy`, `Bike`, `Monster`, `Truck`, `Formula`, `Kart`, `Rover`), with upgradeable Engine, Suspension, Tires, and Fuel Tank.
- **18 Handcrafted Maps** — Countryside, Desert, Arctic, Moon, Candy, Volcano, Synthwave, Bamboo, Beach, Autumn, Mars, Clouds, Crystal, Jungle, Sunset, Haunted, Toybox, and Galaxy—each with custom artwork, terrain geometry, grip, gravity, and scenery.
- **20 Levels + Endless Mode** — Progressive challenge goals on every stage with spaced fuel cans, **1-coin** pickups, **+15 coins** & **+35% boost** per flip (frontflips, backflips, and multi-flips), and **+10 coins** for Big Air.
- **10 Procedural Gen-Z Music Tracks** — Synthesized live with Web Audio API (`Drift Phonk`, `Hyper-Pop`, `Metro Trap`, `Jersey Club`, `Synthwave`, `Liquid DnB`, `Pluggnb`, `Afro-Beat`, `Electro`, `Chill Lo-Fi`, plus `Music Off`).
- **10 Driver Avatars & First-Time Profile Onboarding** — Every new visitor chooses their avatar, display name, `@handle`, and bio right after the 0–100% loading screen.
- **Personal Run History & Light/Dark Theme** — Scores persist locally in `localStorage` and optionally sync to the Express/MongoDB backend. Includes a 3-line slide-out index menu, cookie consent banner, and instant light/dark theme toggle.

---

## Controls

| Action | Hand Gesture | Keyboard |
| :--- | :--- | :--- |
| Gas / Accelerate | Open Palm (4–5 fingers) | `D` or `→` |
| Brake / Reverse | Closed Fist (0–1 fingers) | `A` or `←` |
| Nitro Boost | Peace Sign (2 fingers) | `Space` or `Shift` |
| Air Pitch / Flip | Tilt Wrist Left / Right | `Q` / `E` or `W` / `S` |
| Pause / Resume | — | `P` or `Esc` |
| Quick Restart | — | `R` |
| Mute / Unmute Audio | — | `M` |

---

## Tech Stack

- **Frontend:** React 19, TypeScript, Vite 8, Tailwind CSS v4, Lucide Icons, HTML5 Canvas
- **Vision & Audio:** `@mediapipe/tasks-vision`, Web Audio API
- **Backend:** Express 4, Node.js (`tsx`), Mongoose 9 / MongoDB (optional)

---

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/PanthShah2007/<your-repo-name>.git
cd <your-repo-name>
```

### 2. Install dependencies

```bash
npm install
```

### 3. Configure environment variables

Copy `.env.example` to `.env`:

```bash
cp .env.example .env
```

| Variable | Required | Description |
| :--- | :--- | :--- |
| `PORT` | No | Server port (defaults to `3000`). |
| `MONGODB_URI` | No | MongoDB connection string for persistent leaderboard scores. If omitted, scores are stored in memory automatically. |
| `APP_URL` | No | Hosted URL of the application. |

### 4. Run locally

```bash
npm run dev
```

Open `http://localhost:3000` in your browser. Allow webcam permission if you want to drive using hand gestures (well-lit room recommended), or start driving immediately with keyboard controls.

### 5. Available Scripts

```bash
npm run dev      # Start Express + Vite dev server on port 3000
npm run build    # Build production bundle into dist/
npm run start    # Start production server
npm run lint     # Type-check with TypeScript (tsc --noEmit)
```

---

## Project Structure

```text
├── server/
│   ├── db.ts                # MongoDB connection & in-memory score fallback
│   ├── models/Score.ts      # Mongoose schema & types
│   └── routes/api.ts        # REST API routes (/health, /stats, /scores)
├── server.ts                # Express entry point & Vite dev middleware
├── src/
│   ├── assets/images/       # Bespoke map backdrops & 10 driver avatars
│   ├── components/          # Navbar, Footer, GameView, CreateProfileModal, etc.
│   ├── game/                # Physics engine, vehicles, stages, avatars, Web Audio
│   ├── hooks/               # MediaPipe hand gesture tracking hook
│   ├── pages/               # Home, Controls, Garage, Scores, Profile pages
│   ├── types/               # Shared TypeScript interfaces
│   └── utils/               # localStorage persistence helpers
├── .env.example
├── package.json
└── vite.config.ts
```

---

## API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Server health & storage mode (`mongodb` or `memory`) |
| `GET` | `/api/stats` | Aggregated leaderboard statistics |
| `GET` | `/api/scores?stage=all&limit=20` | List top scores (filterable by stage) |
| `POST` | `/api/scores` | Validate and store a run score |

---

## Developer

**Panth Shah**

- LinkedIn: [linkedin.com/in/panth-shah-445144389](https://www.linkedin.com/in/panth-shah-445144389)
- GitHub: [github.com/PanthShah2007](https://github.com/PanthShah2007)
- Email: [panthshah2007@gmail.com](mailto:panthshah2007@gmail.com)
