<div align="center">

<br />

<a href="https://uynflix.vercel.app">
  <img src="./public/brand/logo-lockup.svg" alt="Uynflix — Liquid Glass Cinema" width="340" />
</a>

<br />
<br />

### **Liquid Glass Cinema · Beyond Streaming**

*A bespoke full-stack streaming sanctuary with real WebGL2 liquid-glass refraction, HLS-first playback, and synchronized Watch Parties.*

<br />

[![Live Demo](https://img.shields.io/badge/LIVE-uynflix.vercel.app-050505?style=for-the-badge&logo=vercel&logoColor=white&labelColor=18181B)](https://uynflix.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.2-050505?style=for-the-badge&logo=next.js&logoColor=white&labelColor=18181B)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-050505?style=for-the-badge&logo=react&logoColor=E4E4E7&labelColor=18181B)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-v4-050505?style=for-the-badge&logo=tailwindcss&logoColor=E4E4E7&labelColor=18181B)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas-050505?style=for-the-badge&logo=mongodb&logoColor=E4E4E7&labelColor=18181B)](https://www.mongodb.com/)
[![PWA](https://img.shields.io/badge/PWA-Installable-050505?style=for-the-badge&logo=pwa&logoColor=E4E4E7&labelColor=18181B)](#installable-pwa)

<br />

[Explore Live](https://uynflix.vercel.app) · [Features](#-experience--features) · [Watch Party](#-watch-party--danmaku) · [Architecture](#-system-architecture) · [Quick Start](#-quick-start)

<br />

<img src="./src/app/opengraph-image.png" alt="Uynflix Preview" width="880" />

</div>

<br />

---

## ✦ The Philosophy

> *"Where every frame floats on obsidian glass."*

**Uynflix** began as a private cinema crafted for one person — and evolved into an obsessive engineering study in modern web cinematography. Stripped of clutter and wrapped in a custom **WebGL2 Liquid Glass** design language over `#050505` obsidian surfaces, it pairs resilient multi-provider HLS streaming with real-time **Watch Parties**, floating **Danmaku**, and cross-device playback continuity.

---

## ◈ Experience & Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🫧 WebGL2 Liquid Glass UI</h3>
      Custom refraction engine (<code>src/components/liquid-glass</code>) powered by WebGL2 shaders, optical lenses, wave renderers, and monochrome glass primitives — buttons, cards, dialogs, tabs, popovers, and slide-to-confirm controls that physically bend light over movie artwork.
    </td>
    <td width="50%" valign="top">
      <h3>🎬 HLS-First Playback Engine</h3>
      Native <code>hls.js</code> <code>DirectStreamPlayer</code> with automatic network & media error recovery, direct <code>.m3u8</code> extraction from embed sources, exact-timestamp resume, buffering telemetry, and graceful fallback to multi-server iframe playback.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>⚡ Dual-Provider Hedged Aggregation</h3>
      Aggregates <strong>KKPhim</strong> and <strong>NguồnC</strong> with HLS-first priority, hedged racing (<code>450ms</code> delay), provider cooldown circuit-breaking, in-memory LRU caching, and <code>canonicalKey</code> normalization so history stays intact across sources.
    </td>
    <td width="50%" valign="top">
      <h3>🍿 Watch Party &amp; Danmaku</h3>
      Spin up a 6-character room in one click. Host-controlled hybrid HLS synchronization, <strong>3-2-1 iframe sync countdown</strong>, live floating <strong>Douyin-style Danmaku</strong> overlay, real-time room chat, and active participant presence.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>☁️ Hybrid Sync &amp; Presence</h3>
      NextAuth Credentials + JWT authentication backed by native MongoDB pooling. Instant local reads paired with cloud-synced watch history, <em>Continue Watching</em> progress, online presence heartbeats, and an isolated <code>/admin</code> console.
    </td>
    <td width="50%" valign="top">
      <h3>📱 Installable PWA</h3>
      Full Web App Manifest, standalone fullscreen viewport (<code>viewport-fit=cover</code>), maskable adaptive icons, translucent iOS status bar, and a custom <code>IOSInstallPrompt</code> for native-like mobile cinema.
    </td>
  </tr>
</table>

---

## 🍿 Watch Party & Danmaku

Watching together shouldn't feel like sharing a laggy screen. Uynflix's Watch Party engine (`src/lib/watchParty.js` + `src/app/(main)/watch-party/[code]`) is built to stay lightweight on serverless infrastructure:

- **Instant Rooms**: Cryptographically generated 6-character room codes (`ABCDEFGHJKLMNPQRSTUVWXYZ23456789`) with automatic **4-hour TTL** cleanup.
- **Hybrid Sync Protocol**:
  - *Direct HLS streams*: Fine-grained host playback state & timestamp synchronization.
  - *Embed iframes*: Coordinated **3-2-1 countdown** so every viewer starts on the same beat.
- **Floating Danmaku & Chat**: Messages render both in the side chat drawer and as kinetic **Douyin-style Danmaku** gliding across the viewport, protected by input sanitization and a `1.5s` rate-limit cooldown.
- **Smart Presence Polling**: Tracks active viewers within a `25s` heartbeat window while hardening timeouts and polling intervals against serverless cold starts and `504`s.

---

## ⬡ System Architecture

```mermaid
flowchart LR
    subgraph Client["Client · Liquid Glass Shell"]
        UI["WebGL2 Liquid Glass UI\nFramer Motion · Swiper"]
        Player["DirectStreamPlayer\nHLS.js · Iframe Fallback"]
        WP["Watch Party Client\nDanmaku · Hybrid Sync"]
    end

    subgraph Next["Next.js 16 App Router · Vercel"]
        RSC["Async Server Components\nParallel Data Fetching"]
        API["Route Handlers\n/api/movies · /history · /presence · /watch-party"]
        Auth["NextAuth.js\nCredentials + JWT + Admin Guard"]
    end

    subgraph External["Upstream & Persistence"]
        KK["KKPhim API\nphimapi.com"]
        NC["NguồnC API\nphim.nguonc.com"]
        DB[("MongoDB Atlas\nNative Pooled Driver")]
    end

    UI --> RSC
    Player --> API
    WP --> API
    RSC --> KK & NC
    API --> KK & NC
    API --> DB
    Auth --> DB
```

<details>
<summary><strong>Deep Dive: Key Engineering Decisions</strong></summary>

<br />

1. **Hedged Multi-Provider Resilience (`src/lib/movieProvider.js`)**
   - Uses a `450ms` hedge delay, strict per-environment timeouts (`3.5s` server / `8s` client), and a `60s` cooldown circuit breaker when an upstream provider degrades.
   - Normalizes heterogeneous payloads into a unified schema keyed by `canonicalKey` (`origin_name` + `year`), preventing duplicate history entries when switching between KKPhim and NguồnC.
2. **Hardened HLS Recovery (`src/components/watch/DirectStreamPlayer.js`)**
   - Dynamically imports `hls.js` on the client, enforces `https:` streams, configures `30s` forward / `60s` back buffers, recovers from transient network/media stalls, and avoids false fallbacks during React effect cleanup.
3. **Native MongoDB Pooling (`src/lib/mongodb.js`)**
   - Uses the native `mongodb` driver directly (no ORM overhead) with a cached `MongoClient` promise for fast serverless cold starts and safe HMR reuse in development.
4. **Zero-Latency Hybrid State**
   - Watch progress and UI transitions update optimistically on the client while syncing asynchronously with `/api/history` and `/api/presence`.

</details>

---

## ⌘ Tech Stack

| Layer | Technology | Role |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.2` (App Router) | Server Components, Route Handlers, Metadata & PWA Manifest |
| **UI Core** | React `19.2` · TypeScript `6` | Concurrent UI, typed Liquid Glass WebGL2 components |
| **Styling & Motion** | Tailwind CSS `v4` · Framer Motion `12` · Swiper `12` | Obsidian dark design system, cinematic transitions, carousels |
| **Glass Engine** | WebGL2 · `@ui-sdk/core` · `@ui-sdk/react` | Real-time optical refraction & tactile glass controls |
| **Streaming** | `hls.js` `1.6.13` | Adaptive HLS playback, recovery & timestamp sync |
| **Auth & Security** | NextAuth.js `4.24` · `bcryptjs` | Credentials login, JWT sessions, role-gated Admin APIs |
| **Database** | MongoDB Atlas (Native Driver `6.21`) | Users, watch history, presence, Watch Party rooms & messages |
| **Icons & Deploy** | Lucide React · Vercel | Crisp vector iconography & edge/serverless deployment |

---

## ▤ Project Map

```text
Uynflix/
├── public/
│   ├── brand/                       # Monochrome Liquid Glass SVG mark & lockup
│   └── icons/                       # PWA icons (192, 512, maskable-512)
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   ├── home/                # Server-fetched hero, rails & Continue Watching
│   │   │   ├── movie/[slug]/        # Film detail & artwork showcase
│   │   │   ├── watch/[slug]/        # Cinema player, episode rail, server switcher
│   │   │   ├── watch-party/[code]/  # Synchronized co-watching room + Danmaku
│   │   │   ├── danh-sach/           # Filtered catalog by category, genre & country
│   │   │   ├── search/              # Instant movie discovery
│   │   │   ├── history/ & account/  # Personal watch history & profile
│   │   │   └── login/ & register/   # Glassmorphic authentication flows
│   │   ├── admin/                   # Admin dashboard, users & history telemetry
│   │   ├── api/                     # Route Handlers (auth, movies, history, presence, watch-party, admin)
│   │   └── manifest.js              # Dynamic PWA manifest
│   ├── components/
│   │   ├── liquid-glass/            # WebGL2 glass engine, wave renderer & UI primitives
│   │   ├── watch/                   # DirectStreamPlayer, WatchPlayer, WatchMetadata, WatchTabs
│   │   ├── watch-party/             # DanmakuOverlay, WatchPartyChat, WatchPartyMenu
│   │   └── ...                      # Header, Sidebar, HeroSlider, ContinueWatching, PresenceHeartbeat
│   └── lib/
│       ├── movieProvider.js         # Dual-provider hedged fetcher, cache & canonical normalization
│       ├── watchParty.js            # Room codes, TTLs, sanitization & participant serialization
│       ├── mongodb.js               # Pooled MongoDB Atlas client
│       └── auth.js                  # NextAuth configuration & admin email guard
└── tools/                           # Node.js verification suites (provider, user API, watch-party)
```

---

## ▸ Quick Start

### 1. Clone & Install

```bash
git clone https://github.com/hbtungg/forUynCinema.git uynflix
cd uynflix
npm install
```

### 2. Configure Environment

Create `.env.local` in the project root:

```env
MONGODB_URI=mongodb+srv://<user>:<password>@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_DB=ForUynDB
NEXTAUTH_SECRET=<generate with: openssl rand -base64 32>
NEXTAUTH_URL=http://localhost:3000
ADMIN_EMAIL=admin@example.com
```

### 3. Run Locally

```bash
npm run dev
```

Open **[http://localhost:3000](http://localhost:3000)** and step into the theater.

### 4. Build, Lint & Verify

```bash
# Production build & ESLint
npm run build
npm run lint

# Run unit / integration test suites
node --test tools/movie-provider.test.mjs
node --test tools/user-api.test.mjs
node --test tools/watch-party.test.mjs
```

---

<br />

<div align="center">

<img src="./public/brand/logo-mark.svg" alt="Uynflix Mark" width="38" />

<br />
<br />

**Crafted with obsession by [hb.tungg](https://github.com/hbtungg)**  
*Dedicated to Thu Uyên ❤️*

</div>
