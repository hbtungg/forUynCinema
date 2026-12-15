<div align="center">

<br />

<a href="https://uynflix.vercel.app">
  <img src="./public/brand/logo-lockup.svg" alt="Uynflix — Multi-Theme Hybrid Cinema Platform" width="360" />
</a>

<br />
<br />

### **Next-Generation Multi-Theme Hybrid Cinema · Engineered Beyond Streaming**

*A flagship full-stack streaming sanctuary built on **Next.js 16**, **React 19**, and **MongoDB Atlas** — uniting a bundle-isolated **WebGL2 Liquid Glass** optics engine, four hot-swappable visual universes, resilient hedged HLS playback, synchronized **Watch Parties** with **Custom Danmaku**, and a zero-overhead **Gamification & Social Telemetry** ecosystem.*

<br />

[![Live Production](https://img.shields.io/badge/LIVE-uynflix.vercel.app-050505?style=for-the-badge&logo=vercel&logoColor=white&labelColor=18181B)](https://uynflix.vercel.app)
[![Next.js](https://img.shields.io/badge/Next.js-16.2_Turbopack-050505?style=for-the-badge&logo=next.js&logoColor=white&labelColor=18181B)](https://nextjs.org/)
[![React](https://img.shields.io/badge/React-19.2-050505?style=for-the-badge&logo=react&logoColor=E4E4E7&labelColor=18181B)](https://react.dev/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind-CSS_v4-050505?style=for-the-badge&logo=tailwindcss&logoColor=E4E4E7&labelColor=18181B)](https://tailwindcss.com/)
[![MongoDB](https://img.shields.io/badge/MongoDB-Atlas_Pooled-050505?style=for-the-badge&logo=mongodb&logoColor=E4E4E7&labelColor=18181B)](https://www.mongodb.com/)
[![WebGL2](https://img.shields.io/badge/WebGL2-Isolated_Engine-050505?style=for-the-badge&logo=webgl&logoColor=E4E4E7&labelColor=18181B)](#-multi-theme-hybrid-architecture)
[![PWA](https://img.shields.io/badge/PWA-Installable-050505?style=for-the-badge&logo=pwa&logoColor=E4E4E7&labelColor=18181B)](#-architectural-pillars)

<br />

[Launch Live App](https://uynflix.vercel.app) · [Multi-Theme Engine](#-multi-theme-hybrid-architecture) · [Watch Party & Danmaku](#-watch-party--custom-danmaku-protocol) · [Gamification & Cosmetics](#-gamification-animated-frames--limited-cosmetics) · [System Architecture](#-system-architecture) · [Deployment](#-quick-start)

<br />

<img src="./src/app/opengraph-image.png" alt="Uynflix Platform Showcase" width="880" />

</div>

<br />

---

## ✦ Architectural Manifesto

> *"Where obsidian WebGL2 refraction meets resilient distributed streaming — without sacrificing a single millisecond of Time to First Byte."*

**Uynflix** started as a private theater crafted for one person and evolved into a production-grade engineering showcase for modern web cinematography. Every layer of the stack is intentionally engineered for **zero-compromise performance on serverless infrastructure**: strict client-bundle isolation for heavy GPU shaders, zero-FOUC pre-hydration theming that preserves full Incremental Static Regeneration (ISR), hedged multi-provider HLS aggregation with circuit breaking, and real-time social co-watching.

---

## ◈ Architectural Pillars

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🎨 Multi-Theme Hybrid Architecture</h3>
      Four distinct, hot-swappable visual worlds — <strong>Liquid Glass</strong> (WebGL2 optical refraction), <strong>Netflix Cinema</strong>, <strong>Retro 80s</strong> (Synthwave CRT), and <strong>Góc Nhỏ 9x</strong> (2005 Vietnamese Web/WAP portal with snowfall &amp; golden marquee) — with zero layout shift and zero video interruption during live switching.
    </td>
    <td width="50%" valign="top">
      <h3>🧊 Zero-Overhead WebGL2 Isolation</h3>
      All <code>liquid-glass</code> primitives are routed through 12 dynamic <code>ThemeAdapter</code> gateways. Non-glass themes and mobile viewports (<code>&lt; 768px</code>) download <strong>0 bytes of WebGL2 shaders</strong>. Switching away cleanly invokes <code>disposeGlassEngine()</code> to purge GPU textures, observers, and listeners.
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>🎬 Resilient HLS-First Streaming Engine</h3>
      Adaptive <code>hls.js</code> <code>DirectStreamPlayer</code> featuring automated network &amp; media stall recovery, direct <code>.m3u8</code> extraction, exact-second cloud resume, and seamless fallback to multi-server embeds — backed by dual-provider hedged racing (<code>450ms</code> hedge delay) and <code>canonicalKey</code> deduplication.
    </td>
    <td width="50%" valign="top">
      <h3>🍿 Synchronized Watch Party &amp; Custom Danmaku</h3>
      One-click 6-character co-watching rooms with 4-hour TTL auto-cleanup, host-authoritative HLS timestamp sync, coordinated <strong>3-2-1 iframe countdowns</strong>, bubble-aligned chat, and room-wide <strong>Custom Danmaku</strong> (color, size, pill/floating modes, speed &amp; opacity).
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>👑 Gamification, Animated Frames &amp; Limited Cosmetics</h3>
      Automatic daily visit streaks via presence heartbeats, XP &amp; Level progression, Olympic 3-tier Leaderboards, <strong>7 GPU-composited spinning CSS Avatar Frames</strong>, distinct high-tier Title Badges, hidden Admin-exclusive <strong>Limited Cosmetics</strong> with instant push notifications, and a live-togglable <strong>Christmas Event</strong> (snowfall, 2x XP, daily gift box).
    </td>
    <td width="50%" valign="top">
      <h3>💬 Social Community, Mini Profiles &amp; Cinema Passport</h3>
      Per-film quick emoji reactions (<code>🔥 😂 😭 🤯</code>) &amp; moderated comment threads, interactive <strong>Mini Profile Cards</strong> accessible from Leaderboards, Watch Parties &amp; comments, a shareable monthly <strong>Cinema Passport</strong> recap, and a standalone installable <strong>PWA</strong> experience.
    </td>
  </tr>
</table>

---

## 🎨 Multi-Theme Hybrid Architecture

Uynflix's theming engine (`src/lib/theme.js`, `src/lib/siteSettings.js`, `src/components/theme/`, `src/app/themes.css`) solves three classic full-stack theming challenges simultaneously:

| Theme ID | Visual Identity | GPU / Bundle Footprint | Signature Aesthetics |
| :--- | :--- | :--- | :--- |
| **`liquid-glass`** | Obsidian Optical Cinema | Dynamic WebGL2 (Desktop only) · CSS Frosted Glass (Mobile) | Real-time light refraction, tactile spring physics, `#050505` monochrome depth |
| **`netflix`** | Flat Theatrical Dark | **0 KB WebGL2** · Pure CSS Tokens | Deep `#141414` cinema canvas, iconic `#E50914` accents, crisp `4–8px` geometry |
| **`retro-80s`** | Synthwave CRT Arcade | **0 KB WebGL2** · Pure CSS Tokens | Midnight violet `#090414`, neon magenta/cyan borders, `Chakra Petch` typography, video-isolated CRT scanlines |
| **`wap-9x`** | 2005 Nostalgic Portal | **0 KB WebGL2** · Pure CSS Tokens | Starry night snowfall backdrop, framed ice-white portal, 3D glossy blue bars, yellow-on-black marquee ticker |

### How Zero-FOUC + Full ISR Coexist
1. **Cached Global Default:** The Admin Center persists `defaultTheme` and `noelEventEnabled` in MongoDB Atlas (`site_settings`), served to `RootLayout` via `unstable_cache` (300s TTL, tag `'site-settings'`) and invalidated instantaneously via `revalidateTag('site-settings')` on update.
2. **Pre-Hydration Priority Script:** A synchronous inline script in `<head>` resolves `Cookie (uyn_theme)` → `localStorage` → `SSR defaultTheme` **before the browser's first paint**, guaranteeing **0ms flash of unstyled content** while keeping `/home`, `/movie/[slug]`, and `/watch/[slug]` 100% ISR-cached.
3. **Teardown Safety & Live-Switch Continuity:** Switching themes never remounts `{children}` or `<video>` players (zero `key={theme}` wrappers). Leaving `liquid-glass` locks out engine creation immediately, waits one animation frame for React to unmount `Glass*` subtrees, and executes `disposeGlassEngine()` (`WEBGL_lose_context` + `AbortController` + `MutationObserver.disconnect()`).

---

## 🍿 Watch Party & Custom Danmaku Protocol

Built to deliver low-latency social viewing on serverless infrastructure (`src/lib/watchParty.js`, `src/components/watch-party/`):

- **Ephemeral Rooms:** Cryptographically generated 6-character room codes with MongoDB TTL indexes for automatic 4-hour lifecycle cleanup.
- **Hybrid Playback Sync:**
  - *Direct HLS Streams:* Sub-second host playback state & seek synchronization.
  - *Iframe Fallbacks:* Synchronized **3-2-1 countdown overlay** aligning all viewers to the same beat.
- **Custom Danmaku Engine (`DanmakuOverlay.js`):**
  - *Room-Synced Sender Styling:* Server-validated whitelist of **7 vibrant colors**, **3 typography scales** (`sm` / `md` / `lg`), and **2 render modes** (`pill` frosted capsule or `clean` Bilibili-style floating text).
  - *Personal Viewer Controls:* Client-persisted scroll velocity (`slow` / `normal` / `fast`) and opacity slider (`40% – 100%`) with a live inline preview inside the chat drawer.
- **Modernized Chat Channel (`WatchPartyChat.js`):** Left/right bubble alignment, animated `<UserAvatar>` frames beside every message, Title Badges, clickable **Mini Profile Cards**, and seasonal Noel quick reactions (`🎅 🎄 ⛄ 🎁 ❄️`).

---

## 👑 Gamification, Animated Frames & Limited Cosmetics

Engineered for **near-zero database overhead** (~30–80 bytes of ID references per user; all visual definitions compiled statically in pure CSS):

- **Automatic Visit Streaks:** Powered by `PresenceHeartbeat` → `POST /api/presence` using Vietnam timezone (`UTC+7`). Simply visiting Uynflix records the daily streak, awards XP (doubled during seasonal events), and unlocks 3 / 7 / 30-day milestone achievements automatically.
- **7 Animated Pure-CSS Avatar Frames (`UserAvatar.js`):** GPU-composited rotating conic-gradient rings + tailored pulsing auras that keep the inner avatar and top crest upright — spanning Level/Achievement unlocks, Admin-exclusive `⚡ Chí Tôn Admin`, Seasonal `🎄 Vòng Nguyệt Quế Noel`, and the sovereign Limited **`👑 Hoàng Hậu Hoa Hồng 💖`**.
- **Hidden Limited Cosmetics & Instant Notifications:** Limited Titles (headlined by the sovereign **`👑 Vợ iu của Tùng 💖`**) and Limited Frames are completely hidden from regular users until granted by an Admin in `/admin/users`. Granting automatically equips (optional), inserts a targeted record in `user_notifications`, and triggers a celebratory real-time toast + unread indicator in the Header Bell.
- **Seasonal Christmas Event (Admin-Controlled):** Single-click toggle in `/admin` enabling global CSS snowfall, **2x XP** across watch progress & streaks, a daily **Noel Gift Box** inside the Header Bell (random `+75–200 XP`, personalized wishes, and automatic unlock of the Noel Title + Frame), and festive Watch Party reactions.
- **Olympic Leaderboard & Cinema Passport:** 3-tier elevated podium (`/leaderboard`) with live Avatar Frames, interactive **Mini Profile Cards**, per-movie **Community Reactions & Comments**, and a shareable monthly **Cinema Passport** (`/account`).

---

## ⬡ System Architecture

```mermaid
flowchart LR
    subgraph Client["Client · Multi-Theme Hybrid Runtime"]
        Theme["ThemeProvider + 12 ThemeAdapters\n4 Themes · Isolated WebGL2 Lifecycle"]
        Player["DirectStreamPlayer\nHLS.js · Multi-Server Fallback"]
        Social["Watch Party · Custom Danmaku\nCommunity · Mini Profiles · Passport"]
    end

    subgraph Next["Next.js 16 App Router · Vercel Edge & Serverless"]
        RSC["Server Components + ISR\nZero-FOUC Pre-Hydration"]
        API["Route Handlers\n/movies · /community · /history · /presence\n/watch-party · /gamification · /notifications · /events · /admin"]
        Auth["NextAuth.js\nCredentials · JWT · CSRF & Admin Guards"]
    end

    subgraph External["Upstream Providers & Persistence"]
        KK["KKPhim API\nphimapi.com"]
        NC["NguồnC API\nphim.nguonc.com"]
        DB[("MongoDB Atlas\nNative Pooled Driver + TTL Indexes")]
    end

    Theme --> RSC
    Player --> API
    Social --> API
    RSC --> KK & NC
    RSC --> DB
    API --> KK & NC
    API --> DB
    Auth --> DB
```

<details>
<summary><strong>Deep Dive: Core Engineering Decisions</strong></summary>

<br />

1. **Hedged Multi-Provider Resilience (`src/lib/movieProvider.js`)**
   - Races KKPhim and NguồnC with a `450ms` hedge delay, strict per-environment timeouts (`3.5s` server / `8s` client), and a `60s` cooldown circuit breaker on upstream degradation.
   - Normalizes heterogeneous responses into a unified schema keyed by `canonicalKey` (`origin_name` + `year`), preserving continuous watch history across providers.
2. **Hardened HLS Recovery (`src/components/watch/DirectStreamPlayer.js`)**
   - Dynamically loads `hls.js` on the client, enforces `https:` streams, configures `30s` forward / `60s` back buffers, recovers from transient stalls, and prevents false fallbacks during React effect teardown.
3. **Native MongoDB Connection Pooling (`src/lib/mongodb.js`)**
   - Uses the official `mongodb` driver directly (zero ORM overhead) with cached `MongoClient` promises and automated index provisioning (`users`, `history`, `leaderboard_buckets`, `watch_rooms`, `watch_room_messages`, `user_notifications`, `movie_comments`, `movie_reactions`, `rate_limits`).
4. **Decoupled Toast Queue (`src/lib/toastStore.js`)**
   - Re-exports `@ui-sdk/react/toast` independently of `liquid-glass`, allowing imperative `toast()` calls across all routes without ever pulling WebGL2 shaders into non-glass bundles.

</details>

---

## ⌘ Technology Stack

| Layer | Technologies | Responsibility |
| :--- | :--- | :--- |
| **Framework** | Next.js `16.2` (App Router · Turbopack) | Server Components, ISR, Route Handlers, Metadata & PWA Manifest |
| **UI Runtime** | React `19.2` · TypeScript `6` | Concurrent rendering, typed `ThemeAdapter` & `liquid-glass` primitives |
| **Design & Motion** | Tailwind CSS `v4` · Framer Motion `12` · Swiper `12` | 4-theme CSS token architecture, GPU-composited frame/badge animations |
| **Optical Engine** | WebGL2 · `@ui-sdk/core` · `@ui-sdk/react` | Dynamically isolated real-time glass refraction & accessible headless primitives |
| **Media Engine** | `hls.js` `1.6.13` | Adaptive bitrate HLS streaming, error recovery & Watch Party sync |
| **Auth & Security** | NextAuth.js `4.24` · `bcryptjs` | Credentials auth, JWT sessions, CSRF origin validation & Admin role guards |
| **Data Layer** | MongoDB Atlas (Native Driver `6.21`) | Pooled persistence, TTL auto-expiration, aggregation pipelines & rate limiting |
| **Iconography & Cloud** | Lucide React · Vercel | Crisp vector iconography & zero-config serverless deployment |

---

## ▤ Project Topology

```text
Uynflix/
├── public/
│   ├── brand/                           # Monochrome SVG brand mark & lockup
│   └── icons/                           # Adaptive & maskable PWA icons
├── src/
│   ├── app/
│   │   ├── (main)/
│   │   │   ├── home/                    # ISR Hero showcase, genre rails & Continue Watching
│   │   │   ├── movie/[slug]/            # Film detail, artwork & MovieCommunity
│   │   │   ├── watch/[slug]/            # DirectStreamPlayer, episode selector & community
│   │   │   ├── watch-party/[code]/      # Synchronized co-watching + Custom Danmaku + Chat
│   │   │   ├── danh-sach/ & search/     # Multi-faceted catalog filtering & instant search
│   │   │   ├── leaderboard/             # Olympic 3-tier Podium + clickable Mini Profiles
│   │   │   ├── account/ & history/      # Cinema Passport, Title & Avatar Frame vaults
│   │   │   └── login/ & register/       # Theme-aware authentication flows
│   │   ├── admin/                       # Admin Console: Default Theme, Noel Event, Limited Grants, Telemetry
│   │   ├── api/                         # Route Handlers (movies, community, gamification, notifications, events, watch-party, admin)
│   │   ├── globals.css & themes.css     # 4-theme design tokens, animated Title Badges & Avatar Frames
│   │   └── manifest.js                  # Dynamic PWA Web App Manifest
│   ├── components/
│   │   ├── theme/                       # ThemeProvider, ThemeSwitcher, Wap9xBanner & 12 ThemeAdapters
│   │   ├── liquid-glass/                # Isolated WebGL2 glass engine with disposeGlassEngine()
│   │   ├── watch/                       # DirectStreamPlayer, WatchPlayer, WatchMetadata, WatchTabs
│   │   ├── watch-party/                 # DanmakuOverlay, WatchPartyChat, WatchPartyMenu
│   │   └── ...                          # Header, Sidebar, UserAvatar, TitleBadge, MovieCommunity, UserProfileModal, CinemaPassportCard
│   └── lib/
│       ├── theme.js & siteSettings.js   # 4-theme registry, zero-FOUC init script & cached DB settings
│       ├── gamification.js & Server.js  # XP, Levels, Visit Streaks, Titles, Avatar Frames, Noel Gifts & Recaps
│       ├── movieProvider.js             # Dual-provider hedged fetcher, LRU cache & canonical normalization
│       ├── watchParty.js                # Room codes, TTLs, Custom Danmaku sanitization
│       └── mongodb.js & auth.js         # Pooled MongoDB Atlas driver, indexes & NextAuth guards
└── tools/                               # Node.js verification suites (gamification, movie-provider, rate-limit, user-api, watch-party)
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

### 4. Build, Lint & Verification Suites

```bash
# Production build & ESLint
npm run build
npm run lint

# Run all 15 unit & integration verification tests
node --test tools/*.test.mjs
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
