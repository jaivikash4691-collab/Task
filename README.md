# Neon.bit — Experimental, Intelligent Task Management Platform

Neon.bit is a full-stack productivity workspace built with an experimental dark-editorial visual system (`#101014`, `#191922`, `#C5FF4A`, `#A78BFA`, `#FF796C`, `#F5F1E8`), multi-layered motion architecture, Express REST APIs, JWT + bcrypt authentication, and MySQL persistence.

---

## Core Features

- **Entry Experience (`/`)**: Animated `Anime.js` geometric SVG emblem, split-blur typography (`BlurText`, `DecryptedText`, `ShinyText`, `GradientText`), interactive live Command Sandbox (`BorderTrail`, `SpotlightCard`, `TransitionPanel`, `AnimeProgressRing`), magnetic buttons, and scroll-triggered capability reveals.
- **Authentication (`/login`, `/register`)**: Registration, login, logout, persistent JWT sessions, `bcrypt` password hashing, strict per-user SQL isolation, animated error feedback, password visibility toggles, and a one-click demo account quick-fill.
- **Workspace Overview (`/app`)**: Time-aware greeting, `SlidingNumber` live telemetry clock, inline quick task capture, `Anime.js` radial progress ring, non-generic stepped task metrics (Total, Completed, In Progress, Pending, Overdue), `Recharts` weekly output/priority/status analytics backed by MySQL, upcoming deadlines, and immutable recent activity logs.
- **Task Explorer (`/app/tasks`)**: Full CRUD with backdrop-blur modal, instant search (title & description), status/priority/category/deadline filters, multi-axis sorting, category color studio, animated completion toggles, and deletion confirmation dialogs.
- **Interactive Kanban Board (`/app/kanban`)**: Three columns (`TO DO`, `IN PROGRESS`, `COMPLETED`) with drag-and-drop, Motion `layoutId` card transitions, touch-friendly quick-move controls, priority/deadline badges, and automatic `completed_at` persistence.
- **Temporal Calendar (`/app/calendar`)**: Monthly and weekly view switcher, directional period transitions, priority color-coded task indicators, clickable date agenda inspector, and direct task creation pre-filled to any selected calendar date.
- **Profile & Settings (`/app/settings`)**: Profile editor, client-resized image avatar upload persisted to MySQL, Dark/Light mode polarity switch, notification preference toggles, password rotation, and account telemetry.

---

## Tech Stack & Animation Architecture

### Frontend (`client/`)
- **Core**: React 19, Vite, JavaScript, Tailwind CSS v4, React Router v7, Axios, Lucide React, Recharts
- **Motion (`motion/react`)**: `<MotionConfig reducedMotion="user">`, route transitions, `AnimatePresence` modals/toasts, shared `layoutId` navigation & Kanban card transitions, scroll-triggered reveals.
- **Anime.js (`animejs` v4)**: Scoped SVG timeline animations (`createScope` + `createTimeline` + `stagger`) in `NeonBitLogo`, `AnimeProgressRing`, `AnimeSignalWave`, and `AuthShell`.
- **React Bits (`client/src/components/reactbits/`)**: Adapted JS + Tailwind components — `BlurText`, `DecryptedText`, `ShinyText`, `GradientText`, `Magnet`, `Noise`, `SpotlightCard`, `BorderGlow`, `ClickSpark`.
- **Motion Primitives (`client/src/components/motion-primitives/`)**: Adapted components — `AnimatedBackground`, `BorderTrail`, `GlowEffect`, `Magnetic`, `SlidingNumber`, `TextEffect`, `TextScramble`, `TransitionPanel`.

### Backend & Database (`server/` + `database.sql`)
- **Runtime**: Node.js, Express.js, `mysql2/promise`, `jsonwebtoken`, `bcryptjs`, `cors`, `helmet`, `dotenv`
- **Database Schema (`database.sql`)**: `users`, `categories`, `tasks`, `activity_logs` with primary keys, foreign keys, composite indexes, and parameterized SQL queries.

---

## Project Structure

```text
Task Management/
├── database.sql               # MySQL / MariaDB schema definition
├── package.json               # Root convenience scripts
├── server/
│   ├── .env.example           # Backend environment template
│   ├── src/
│   │   ├── app.js             # Express app & route mounting
│   │   ├── index.js           # Startup schema init + seed check + listen
│   │   ├── config/            # env.js, db.js (mysql2 pool)
│   │   ├── db/                # initSchema.js, seed.js
│   │   ├── middleware/        # auth.js (JWT guard), errorHandler.js
│   │   ├── utils/             # validators.js, activityLogger.js
│   │   └── routes/            # auth, tasks, dashboard, categories, users
│   └── tests/
│       └── api.test.js        # Automated Node API + MySQL integration tests
└── client/
    ├── index.html             # Google Fonts (Space Grotesk, DM Sans, Playfair Display, IBM Plex Mono)
    ├── vite.config.js         # Vite + Tailwind v4 + /api proxy
    └── src/
        ├── api/               # Axios client + bearer token interceptors
        ├── context/           # AuthContext, ThemeContext, ToastContext
        ├── components/        # brand/, layout/, tasks/, ui/, reactbits/, motion-primitives/
        └── pages/             # Landing, Login, Register, Dashboard, Tasks, Kanban, Calendar, Settings
```

---

## Setup & Startup Commands

### 1. Configure MySQL Database
Ensure a MySQL 8.0+ or MariaDB 10.6+ / 11.x server is running on port `3306` (or update `server/.env`).

Import the schema (optional — the backend also ensures tables exist on startup):
```bash
mysql -u root -p < database.sql
```

> **Note on local portable setup:** In this workspace environment, no system MySQL server binary was pre-installed, so a local portable MariaDB 11.8.10 runtime was initialized in `.runtime/` (git-ignored) listening on `127.0.0.1:3306` with user `root` and empty password. You can connect any standard MySQL 8.0+ / MariaDB server by editing `server/.env`.

### 2. Configure Environment Variables
Copy `server/.env.example` to `server/.env` and update credentials if needed:
```env
PORT=5050
NODE_ENV=development
CLIENT_URL=http://localhost:5173

DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=
DB_NAME=neon_bit

JWT_SECRET=replace_with_a_secure_random_secret
JWT_EXPIRES_IN=7d
```

### 3. Install Dependencies
```bash
npm run install:all
```

### 4. Seed Demo Workspace Data
```bash
npm run seed
```
Demo account created by the seed script (also pre-filled via the **Fill Demo** button on `/login`):
- **Email**: `demo@neonbit.io`
- **Password**: `NeonBit#2026`

### 5. Run the Application (Two Terminals)
Terminal 1 — Start Express API (`http://localhost:5050`):
```bash
npm run dev:server
```
Terminal 2 — Start React Vite Frontend (`http://localhost:5173`):
```bash
npm run dev:client
```

### 6. Run Tests & Production Build
```bash
# Backend API + MySQL integration tests
npm run test:server

# Frontend production bundle
npm run build:client
```

---

## REST API Endpoints

- **Auth**: `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`
- **Tasks**: `GET /api/tasks`, `GET /api/tasks/:id`, `POST /api/tasks`, `PUT /api/tasks/:id`, `PATCH /api/tasks/:id/status`, `DELETE /api/tasks/:id`
- **Dashboard**: `GET /api/dashboard/stats`, `GET /api/dashboard/analytics`, `GET /api/dashboard/recent-activity`
- **Categories**: `GET /api/categories`, `POST /api/categories`, `PUT /api/categories/:id`, `DELETE /api/categories/:id`
- **Profile**: `GET /api/users/profile`, `PUT /api/users/profile`, `PUT /api/users/change-password`
- **Health**: `GET /api/health`
