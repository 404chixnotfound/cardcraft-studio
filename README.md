# CardCraft Studio

**Computer Science Group Project — Group 2, Question 8**
*Module 4.3: CSS Box Model, Units & Display*

A modern digital business card studio: pick from 5 templates, customise every
detail, flip between front and back, save designs to your account (MongoDB) or
as a guest (browser), print at true business-card size — and, hidden behind a
subtle `</> Dev Mode` switch, a live **CSS Box Model X-Ray** that overlays the
margin / border / padding / content layers directly on your card.

## Live deployment

- **App:** https://cardcraft-studio-kappa.vercel.app
- **API:** https://cardcraft-studio-api.onrender.com (`/api/health` for status)
- **Database:** MongoDB Atlas free cluster (`cardcraft-cluster`, AWS Ireland)
- **Source:** https://github.com/404chixnotfound/cardcraft-studio

Frontend on Vercel (Hobby), API on Render (free web service — sleeps after
~15 idle minutes, wakes in about a minute), database on Atlas (free M0).
Pushing to `main` redeploys both the frontend and the API automatically.

## Run it locally

You need [Node.js](https://nodejs.org) 18+ and, for accounts, MongoDB
(local install or a free [MongoDB Atlas](https://www.mongodb.com/atlas) cluster).
**Guest Mode works with no database at all** — start with just the client if
you only want to demo the studio and the Box Model Easter egg.

### 1. Backend (Express + MongoDB)

```bash
cd server
cp .env.example .env      # then edit .env: MONGO_URI + a long random JWT_SECRET
npm install
npm run dev               # http://localhost:5000  (GET /api/health to check)
```

### 2. Frontend (React + Vite)

```bash
cd client
npm install
npm run dev               # http://localhost:5173
```

Open http://localhost:5173, choose **Continue as Guest** (or create an
account), pick a template, and design. In the Editor, press
**Ctrl/Cmd + Shift + B** — or click `</> Dev Mode` — to reveal the X-Ray.

> If the client runs somewhere other than `http://localhost:5173`, update
> `CLIENT_ORIGIN` in `server/.env`. If the API runs on another port/host,
> copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

## What's inside

| Area | Implementation |
| --- | --- |
| Templates | Swiss Minimalist, Modern Tech, Editorial Serif, Creative Gradient, Dark Executive (`client/src/styles/card.css`) |
| Editor | Name, role, company, phone, email, website, logo icon, typography, accent colour, and padding / border / radius / margin sliders |
| Card | `3.5 : 2` aspect ratio, `min(100%, 24rem)` width, smooth 3D front/back flip (`transform-style: preserve-3d`) |
| Dev Mode Easter egg | `getComputedStyle()` X-Ray overlay + companion panel: concentric diagram, live px/rem readouts, layer functions, `border-box` vs `content-box` width math, root font-size slider (14–20px), copyable generated CSS |
| Auth | Register / login with bcrypt-hashed passwords + JWT; one-click Guest Mode for frictionless demos |
| My Cards | Save, reopen, duplicate, delete — MongoDB for accounts, `localStorage` for guests |
| Print | `@media print` renders exactly one `3.5in × 2in` card |

## How it maps to the rubric (Module 4.3)

- **Box Model layers** — content, padding, border and margin are real,
  editor-controlled values on `.business-card`, measured live in Dev Mode and
  explained in the companion panel.
- **`box-sizing`** — universal `border-box` reset in `global.css`; the Dev Mode
  toggle switches the card to `content-box` and shows the width math change
  (declared width locked vs. padding + border added on top).
- **Units** — spacing and type use `rem`; the root font-size slider proves
  proportional scaling for accessibility. Border width stays in `px`, print
  size in `in` — each unit where it belongs.
- **Logical properties** — `margin-block`, `padding-inline`, `inline-size`
  etc. throughout, so layout follows writing direction.
- **Display / layout** — CSS grid studio layout, flex card faces, sticky
  glassmorphic navbar, responsive single-column fallback.

## Project structure

```
cardcraft-studio/
├── client/                  # React + Vite frontend
│   └── src/
│       ├── components/      # Navbar, EditorSidebar, BusinessCard,
│       │                    # BoxModelOverlay, BoxModelPanel, AuthModal
│       ├── pages/           # Templates, Studio (editor), MyCards
│       ├── styles/          # global.css (design system), card.css (templates)
│       └── lib/             # cardData.js (templates/defaults), api.js
└── server/                  # Node.js + Express + MongoDB backend
    ├── models/              # User, Card (Mongoose schemas)
    ├── routes/              # auth.js, cards.js (CRUD)
    ├── middleware/          # verifyToken.js (JWT guard)
    └── server.js
```

## API reference

| Method | Route | Auth | Purpose |
| --- | --- | --- | --- |
| GET | `/api/health` | — | Server + database status |
| POST | `/api/auth/register` | — | Create account → `{ user, token }` |
| POST | `/api/auth/login` | — | Log in → `{ user, token }` |
| GET | `/api/cards` | Bearer JWT | List my cards |
| POST | `/api/cards` | Bearer JWT | Save a new card |
| PUT | `/api/cards/:id` | Bearer JWT | Update my card |
| DELETE | `/api/cards/:id` | Bearer JWT | Delete my card |

## Suggested demo flow (presentation)

1. Open Templates, pick **Modern Tech**, click *Use this template*.
2. Edit the name/role live; flip the card to show contact details on the back.
3. Save as Guest, open **My Cards**, duplicate it, reopen the copy.
4. Back in the Editor, press **Ctrl/Cmd + Shift + B**. Walk the four layers
   outside-in: margin → border → padding → content, reading the live values.
5. Drag the **padding slider** — content shrinks, card width stays locked
   (`border-box`). Switch to **`content-box`** — now the card grows instead.
6. Drag the **root font-size slider** to 20px: every `rem` value scales up.
7. Copy the generated CSS, then **Print Card** to show the 3.5in × 2in output.

## Deploy it live (free stack)

The recommended $0 setup: **Vercel** (frontend) + **Render** (API) +
**MongoDB Atlas** (database). Deploy in this order — database, API, frontend —
because each step needs the previous step's URL.

### 0. Put the code on GitHub

Create a repository (e.g. `cardcraft-studio`) and push this folder to it.
Both Vercel and Render deploy from Git and redeploy on every push.
Never commit `server/.env` — the included `.gitignore` already excludes it.

### 1. Database — MongoDB Atlas (free M0)

1. Create a free Atlas account and a **Free (M0)** cluster (512 MB, no card).
2. **Database Access** → add a database user with a strong password.
3. **Network Access** → allow `0.0.0.0/0`. Render's free tier has no fixed
   outbound IP, so this is required; your database password is the lock.
4. **Connect → Drivers** → copy the connection string and insert your
   password + a database name, e.g.
   `mongodb+srv://user:password@cluster0.xxxxx.mongodb.net/cardcraft-studio?retryWrites=true&w=majority`

### 2. API — Render (free web service)

1. In Render: **New → Blueprint**, connect the GitHub repo. The included
   `render.yaml` configures the service (root `server/`, health check
   `/api/health`, generated `JWT_SECRET`).
2. When prompted, paste `MONGO_URI` from step 1. For `CLIENT_ORIGIN`, put
   `http://localhost:5173` for now — you'll update it in step 4.
3. Deploy, then open `https://cardcraft-studio-api.onrender.com/api/health`
   (your URL may differ). Expect `{"ok":true,...,"database":"connected"}`.
   Free services sleep after ~15 idle minutes and take about a minute to
   wake — open this URL a minute before a presentation.

### 3. Frontend — Vercel (free Hobby)

1. In Vercel: **Add New → Project**, import the same GitHub repo.
2. Set **Root Directory** to `client`. Vite is auto-detected
   (`npm run build` → `dist`); `client/vercel.json` handles SPA rewrites.
3. Add an environment variable: `VITE_API_URL` =
   `https://cardcraft-studio-api.onrender.com` (your Render URL, no trailing
   slash). Vite bakes this in at build time, so changing it later needs a
   redeploy.
4. Deploy. You get a live URL like `https://cardcraft-studio.vercel.app`.

### 4. Connect the two

Back in Render → your service → **Environment**, set
`CLIENT_ORIGIN=https://cardcraft-studio.vercel.app,http://localhost:5173`
(your real Vercel URL) and save — Render redeploys automatically.
Then open the Vercel URL, create an account, save a card, and confirm it
appears under My Cards after a refresh. That's the full stack live.

> Frontend-only alternative: skip steps 1–2 and deploy just the client.
> Guest Mode, templates, the editor, Dev Mode and printing all work;
> only account login/saving needs the API. A `netlify.toml` is included
> if you prefer Netlify over Vercel for the frontend.

## Troubleshooting

- **"Could not reach the server"** — the API isn't running; start it in
  `server/`, or use Guest Mode (no server needed).
- **Server exits on start** — `server/.env` is missing `MONGO_URI` or
  `JWT_SECRET`, or MongoDB isn't reachable at that URI.
- **Login works but cards don't load** — check `CLIENT_ORIGIN` in
  `server/.env` matches the client's URL exactly.

## Motion landing / UI integration

The client uses Vite + React 18 and supports incremental TypeScript and
Tailwind CSS 3.4. Existing JSX stays in place; TypeScript components are
checked with `npm run typecheck` in `client/`.

- Reusable UI components: `client/src/components/ui/`. This is the shadcn
  convention, so CLI-generated UI primitives have a predictable home and
  `@/components/ui/...` imports work without disturbing existing app components.
- Global design tokens / style entry: `client/src/styles/global.css`.
- Business-card physical layout and template art: `client/src/styles/card.css`.
- TypeScript and Vite both resolve `@/*` to `client/src/*`.
- Tailwind utilities are enabled with preflight disabled so the existing
  explicit box-model reset and printed card dimensions remain authoritative.
- `components.json` and `src/lib/utils.ts` define the shadcn-compatible paths
  and class merge helper. Use `npx shadcn@latest add <component>` inside
  `client/` to add a compatible primitive if needed. A new project without
  that configuration can set up the CLI with `npx shadcn@latest init`;
  this repository already has its config and does not need reinitialization.

The provided carousel's easing, perspective, rotation, depth and layered
card geometry are adapted in `src/components/ui/3d-card-carousel.tsx`.
It accepts a list of real business-card specimens and an onSelect callback.
The native page scroll drives its finite sequence. Mouse parallax is local
to the scene; touch uses normal page scrolling, and navigation buttons work
without scrolling in reduced-motion mode. No bank-card videos, remote media,
WebGL assets or extra animation library are needed. The same real card
component is used for the editor, gallery and 3D showcase.


## 2026-12-31 evening polish

- **Box Model X-Ray** is now a dotted-line showcase: each layer is an animated dotted/dashed outline with corner ticks, dimension arrows and edge-parked label chips — no colour wash over the card.
- **Landing-first**: the 3D scroll deck is the hero; Editor / My Cards / Dev Mode / Account stay hidden behind the landing until you enter the studio.
- **Company logo upload**: transparent PNG/SVG/WebP (auto-downscaled to ≤512px, alpha preserved) replaces the placeholder icon on both faces and saves with the card (guest + account).
- **Print / PDF**: front and back on one sheet at true 3.5×2in with crop marks and exact colours.
