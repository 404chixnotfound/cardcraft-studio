# CardCraft Studio

**Computer Science Group Project — Group 2, Question 8**
*Module 4.3: CSS Box Model, Units & Display*

Choose from seven double-sided business card designs, edit the text and brand
assets, then print both sides or save the sheet as a PDF. Account designs sync
via MongoDB. Sign in before opening the workspace. The editor includes a
**CSS Box Model X-Ray** with live measurements and an interactive diagram.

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
The client alone can display the public landing page. Sign-in and the
workspace require the API and a connected database.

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

Open http://localhost:5173, choose a template, and sign in to edit it.
Choose **Save design** to add it to your account. In the Editor, press
**Ctrl/Cmd + Shift + B** — or click `</> Dev Mode` — to reveal the X-Ray.

> If the client runs somewhere other than `http://localhost:5173`, update
> `CLIENT_ORIGIN` in `server/.env`. If the API runs on another port/host,
> copy `client/.env.example` to `client/.env` and set `VITE_API_URL`.

## What's inside

| Area | Implementation |
| --- | --- |
| Templates | Forma, Botanica, Vector, Muse, Sterling, Outline, Meridian (`client/src/styles/card.css`) |
| Editor | Name, role, company, phone, email, website, logo, project photo in Forma, typography, accent colour, and padding / border / radius / margin sliders |
| Card | `3.5 : 2` aspect ratio, `min(100%, 24rem)` width, smooth 3D front/back flip (`transform-style: preserve-3d`) |
| Dev Mode Easter egg | `getComputedStyle()` X-Ray overlay + companion panel: concentric diagram, live px/rem readouts, layer functions, `border-box` vs `content-box` width math, root font-size slider (14–20px), copyable generated CSS |
| Auth | Google or email with one-time verification codes, bcrypt and JWT sessions |
| My Cards | Save, reopen, duplicate and delete account designs in MongoDB |
| Print | `@media print` renders a front and back at `3.5in × 2in` with crop marks on one sheet |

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

1. Open **Templates**, flip the **Forma** card, then click its preview to edit.
2. Edit the name/role live; flip the card to show contact details on the back.
3. Save the design, open **My Cards**, duplicate it, reopen the copy.
4. Back in the Editor, press **Ctrl/Cmd + Shift + B**. Walk the four layers
   outside-in: margin → border → padding → content, reading the live values.
5. Drag the **padding slider** — content shrinks, card width stays locked
   (`border-box`). Switch to **`content-box`** — now the card grows instead.
6. Drag the **root font-size slider** to 20px to see the effect on `rem` values.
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

## Troubleshooting

- **"Could not reach the server"** — the API isn't running; start it in
  `server/` and check `VITE_API_URL`.
- **Server exits on start** — `server/.env` is missing `MONGO_URI` or
  `JWT_SECRET`, or MongoDB isn't reachable at that URI.
- **Login works but cards don't load** — check `CLIENT_ORIGIN` in
  `server/.env` matches the client's URL exactly.

## Frontend development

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

Run `npm test`, `npm run typecheck` and `npm run build` in `client/` before
deploying. The preview carousel, gallery, saved cards, editor, and print sheet
all render `BusinessCard`. The hero in `client/src/components/ui/3d-card-carousel.tsx`
renders the seven template specimens on a vertical 3D wheel. Scroll over the deck,
drag the center card, or use the arrow keys when focused. Tap to flip it.
**Start designing** opens the selected template. Outside the deck the page
scrolls normally. Reduced motion disables tilt and switches cards instantly.
Landing-page and deck styles live in `client/src/styles/landing.css`.

The public landing page previews designs. Editing, saving, printing, Dev Mode,
My cards and profile settings require sign-in. Signed-in visits to the root
or `#home` open `#dashboard`, where users can resume a draft in the current
tab, reopen saved cards or start a new design. Signing in after choosing a
template opens that template directly in `#studio`. Protected deep links return
to their destination after login. The `#templates` link shows a standalone gallery
for signed-in users. A saved token is checked against `/api/auth/me` before
mounting the workspace. The server checks the JWT on every private API request.
Older local designs are left untouched and are never uploaded automatically.

## Design data and assets

| Template | Stored ID | Example |
| --- | --- | --- |
| Forma | `swiss` | Architecture with replaceable project photo |
| Botanica | `editorial` | Floral design |
| Vector | `tech` | Technology |
| Muse | `gradient` | Creative studio |
| Sterling | `dark` | Legal services |
| Outline | `minimal` | Consulting |

The five original IDs still load. Existing saved fields and style values are
preserved, and the new layouts apply when those cards are opened. New documents
use fictional sample identities. Replace them before printing.

The client bundles DM Sans and Instrument Serif via Fontsource. The generated
villa, floral artwork and daylight texture live in `client/public/images/`.
Logos are converted to transparent PNGs up to 512px. Custom photos are JPEGs up
to 1120px. Both are stored with the card as data URLs. An empty photo field
uses the built-in villa in Forma and `none` hides the image. Deploy the API
update with the client to support photo storage and the new Outline ID.
