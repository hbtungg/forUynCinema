# UYNFLIX — BÁO CÁO KIỂM TOÁN KIẾN TRÚC UI & ĐỀ XUẤT HỆ THỐNG MULTI-THEME HYBRID

> **Ngày kiểm toán:** 14/12/2026 · **Phạm vi:** Toàn bộ Web Uynflix (`Next.js 16` + `React 19` + `Tailwind CSS v4` + `MongoDB Atlas`) · **Trạng thái:** Chỉ kiểm toán & đề xuất kiến trúc (chưa chỉnh sửa mã nguồn).

---

## MỤC TIÊU HỆ THỐNG MULTI-THEME HYBRID

Nâng cấp Uynflix sang kiến trúc **Multi-Theme Hybrid** gồm 3 giao diện lõi: `liquid-glass`, `netflix`, `retro-80s` (dễ mở rộng thêm theme mới):

1. **Admin Page:** Cấu hình `defaultTheme` cho toàn hệ thống (lưu trên MongoDB Atlas, có cache/revalidate).
2. **User Interface:** Cho phép người dùng tự chuyển đổi theme bất kỳ lúc nào (Navbar / User Menu), lưu bằng **Cookie** kết hợp `localStorage` để tránh chớp nháy FOUC khi reload.
3. **Cô lập hiệu năng & Bundle:** Khi theme kích hoạt là `netflix` hoặc `retro-80s`, trình duyệt **không tải hoặc khởi tạo** engine WebGL2 của `liquid-glass`. Chỉ dynamic import WebGL2 khi dùng `liquid-glass`.
4. **Tính nhất quán toàn trang:** Mọi trang (Trang chủ, Danh sách, Chi tiết phim, Trình phát video, Phòng xem chung, Tài khoản, Admin) đều đồng bộ theo theme đang chọn mà không xung đột CSS.

---

## PHẦN 1: KẾT QUẢ KIỂM TOÁN CODEBASE HIỆN TẠI

### 1. Bản đồ phụ thuộc WebGL2 & Liquid Glass

- **Core engine & primitives (`src/components/liquid-glass/` — 24 file):**
  - `src/components/liquid-glass/engine.ts` (~3.607 dòng): Singleton WebGL2 engine (`glCanvas.getContext('webgl2', ...)` tại dòng 1696), chứa shader, physics spring, listener toàn cục, cơ chế bypass mobile (`shouldSkipWebGLGlass()` tại dòng 3584) và subtree lite (`isGlassLite()` tại dòng 3597).
  - `src/components/liquid-glass/glass-layer.tsx` (~1.339 dòng) & `src/components/liquid-glass/dom-snapshot.ts`: Import **tĩnh** `engine.ts` và `dom-snapshot.ts`.
  - Mọi component `glass-*.tsx` đều import tĩnh `GlassLayer` (trừ `glass-counter.tsx`).
- **29 file trong ứng dụng đang import trực tiếp từ `@/components/liquid-glass/*`:**
  - **App Shell & Shared (9 file):**
    - `src/components/Providers.js` *(đã dùng `next/dynamic` cho `GlassToaster`)*
    - `src/components/Header.js`
    - `src/components/Sidebar.js`
    - `src/components/Footer.js`
    - `src/components/SearchBox.js`
    - `src/components/HeroSlider.js`
    - `src/components/MovieSection.js`
    - `src/components/ContinueWatching.js`
    - `src/components/IOSInstallPrompt.js`
  - **Watch & Watch Party (6 file):**
    - `src/components/watch/WatchPlayer.js`
    - `src/components/watch/WatchTabs.js`
    - `src/components/watch/WatchMetadata.js`
    - `src/components/watch/WatchRightEpList.js`
    - `src/components/watch-party/WatchPartyMenu.js`
    - `src/components/watch-party/WatchPartyChat.js`
  - **Pages (14 file):**
    - `src/app/page.js`
    - `src/app/not-found.js`
    - `src/app/(main)/home/HomePageClient.js`
    - `src/app/(main)/danh-sach/DanhSachClient.js`
    - `src/app/(main)/movie/[slug]/MovieDetailClient.js`
    - `src/app/(main)/watch/[slug]/WatchClient.js`
    - `src/app/(main)/watch-party/[code]/WatchPartyClient.js`
    - `src/app/(main)/search/page.js`
    - `src/app/(main)/account/page.js`
    - `src/app/(main)/history/page.js`
    - `src/app/(main)/help/page.js`
    - `src/app/(main)/login/page.js`
    - `src/app/(main)/register/page.js`
    - `src/app/admin/users/page.js`
    - `src/app/admin/history/page.js`
- **Đánh giá mức độ tách rời:**
  - **Rất thuận lợi để bọc qua `ThemeAdapter`**, vì 29 file chỉ tiêu thụ đúng ~10 primitive cố định (`GlassButton`, `GlassCard`, `GlassTabs`, `GlassButtonGroup`, `GlassDropdownMenu`, `GlassInput`, `GlassSelect`, `GlassDialog`, `GlassActionButton`, `toast`).
  - **2 điểm nghẽn bundle hiện tại:**
    1. Vì các file import **tĩnh** `GlassButton`/`GlassCard`/..., bundler vẫn đóng gói `engine.ts` + `dom-snapshot.ts` vào client bundle ngay cả trên trang có `data-glass-lite` hoặc trên Mobile.
    2. **11 file** import trực tiếp `toast` từ `src/components/liquid-glass/glass-toast.tsx` — nếu không tách hàm `toast()` ra store độc lập, chỉ riêng lời gọi `toast()` cũng kéo theo `glass-layer.tsx` và `engine.ts` vào bundle của theme `netflix` / `retro-80s`.

---

### 2. Kiến trúc CSS, Tailwind & Styling toàn cục

- **Cấu hình hiện tại:** Dùng **Tailwind CSS v4** (`@import "tailwindcss";` + `@theme` trong `src/app/globals.css`, dòng 1–41). Dự án hiện dùng hệ token đơn sắc (monochrome `#050505` / `#121212` / `#ffffff`) và font hệ thống `--font-main`.
- **Các điểm dễ xung đột giữa 3 theme (`liquid-glass` vs `netflix` vs `retro-80s`):**
  1. **Màu nền & Gradient hard-code:**
     - `src/app/globals.css` (dòng 42–49) chốt cứng `body { background: #050505; color: #fff; }`.
     - `.app-shell` (`src/app/globals.css`, dòng 196–205) chốt cứng `radial-gradient(...)` và `linear-gradient(...)` màu trắng/xám tối.
     - Nhiều JSX dùng trực tiếp class hard-code như `bg-[#0b0b0b]`, `bg-[#141416]`, `bg-white/[0.04]`, `text-[#FAFAFA]` (tập trung nhiều ở `WatchPartyClient.js` — 48 dòng, `account/page.js` — 21 dòng, `leaderboard/page.js` — 14 dòng, `MovieCard.js`).
  2. **Bo góc (Border Radius) hard-code:**
     - `.app-header`, `.app-sidebar`, `.floating-navigation`, `.cinema-hero` đang hard-code `border-radius: 17px` trong `src/app/globals.css` (dòng 120–243).
     - `GlassButton` mặc định `rounded-full`, `GlassCard` mặc định `rounded-[28px]`, `MovieCard` dùng `rounded-xl`.
     - **Xung đột:** `netflix` cần góc gọn (`4px–8px`), còn `retro-80s` cần góc sắc nét (`0px–2px`) kèm viền double/pixel border. Cần chuyển toàn bộ sang CSS variable (`--radius-shell`, `--radius-card`, `--radius-control`).
  3. **`backdrop-filter` & Glass CSS rò rỉ:**
     - `.mobile-liquid-glass` (`globals.css`, dòng 245–256) và `[data-glass-lite] [data-glass-host]:not([data-glass-ready])` (`globals.css`, dòng 258–266) luôn áp `backdrop-filter: blur(...)` và `inset 0 1px 0 white` — cần scope chặt dưới `:root[data-theme="liquid-glass"]`.
     - 7 dòng dùng `backdrop-blur` trực tiếp ngoài `liquid-glass/` ở `WatchPartyClient.js`, `WatchPartyChat.js`, `DanmakuOverlay.js`, `AchievementToast.js`.
  4. **Typography & Tiếng Việt:**
     - Theme `retro-80s` nếu dùng font pixel kiểu cũ (`Press Start 2P`) sẽ **lỗi dấu tiếng Việt**. Cần dùng font hỗ trợ đầy đủ tiếng Việt có chất retro/arcade (như `Chakra Petch` kết hợp `JetBrains Mono` / `Space Mono` qua `next/font/google`).
  5. **Hiệu ứng CRT (Scanline) cho `retro-80s`:**
     - Phải tuyệt đối dùng `pointer-events: none` và **không phủ lên `<video>` / `<iframe>`** (`.watch-frame`) để tránh mờ hình phim hoặc làm giảm hiệu năng giải mã video trên Mobile.

---

### 3. Luồng Render (SSR/Client), Admin & MongoDB Atlas

- **Cơ chế cache hiện tại (điểm sống còn cần giữ):**
  - `src/app/layout.js` hiện là Server Component **tĩnh** (không đọc `cookies()` hay `headers()`).
  - Các trang phim đang dùng **ISR**:
    - `src/app/(main)/home/page.js` (dòng 4): `export const revalidate = 300;`
    - `src/app/(main)/movie/[slug]/page.js` (dòng 5): `export const revalidate = 600;`
    - `src/app/(main)/watch/[slug]/page.js` (dòng 5): `export const revalidate = 600;`
  - `src/app/(main)/watch-party/[code]/page.js` (dòng 9): `export const dynamic = 'force-dynamic';`
- **Cảnh báo kiến trúc khi đọc Cookie tại `RootLayout`:**
  - Nếu gọi `await cookies()` trực tiếp trong `src/app/layout.js`, Next.js 16 sẽ **ép toàn bộ ứng dụng sang dynamic rendering** (mất Full Route Cache / ISR ở `/home`, `/movie/[slug]`, `/watch/[slug]`).
  - **Giải pháp tối ưu (Zero-FOUC + Giữ nguyên 100% ISR):**
    1. `RootLayout` đọc `defaultTheme` từ MongoDB thông qua `unstable_cache(..., ['site-theme-default'], { revalidate: 300, tags: ['site-settings'] })` và gán `<html data-theme={defaultTheme}>`. Cách này **không phá vỡ ISR** và tự làm mới ngay khi Admin lưu bằng `revalidateTag('site-settings')`.
    2. Chèn một inline `<script>` siêu nhẹ (~300 bytes) trong `<head>` của `RootLayout` chạy đồng bộ **trước first paint**: đọc cookie `uyn_theme` (fallback `localStorage.getItem('uyn_theme')`), nếu hợp lệ thì ghi đè `document.documentElement.dataset.theme` trước khi trình duyệt vẽ pixel đầu tiên → **0ms FOUC**, vẫn đồng bộ Cookie + `localStorage`, và giữ trọn ISR cache.
- **MongoDB Atlas & Admin Page:**
  - `src/lib/mongodb.js` dùng `getDb()` kết nối tới `ForUynDB` (tự động `ensureIndexes`). Hiện chưa có collection `site_settings`.
  - Admin Panel (`src/app/admin/layout.js`, `src/app/admin/AdminShell.js`, `src/app/admin/page.js`) đã có sẵn guard `isAdminSession(session)` và 3 mục điều hướng (`Bảng điều khiển`, `Người dùng`, `Giám sát rạp`). Có thể tích hợp ngay thẻ **"Giao diện mặc định (Default Theme)"** trên `/admin` kèm API `GET/PATCH /api/admin/settings`.

---

### 4. Rủi ro trên Mobile & Trình phát video khi Live Switch Theme

Kiểm tra `src/components/liquid-glass/engine.ts` (dòng 3457–3607) phát hiện **3 rủi ro thực tế nghiêm trọng**:

1. **Rò rỉ WebGL2 Context & Global Listeners (Memory Leak):**
   - `engine.ts` lưu singleton `let engine` nhưng **chưa có hàm `disposeEngine()`**.
   - Khi khởi tạo, `createEngine()` gắn hàng loạt listener toàn cục trên `window` (`keydown`, `keyup`, `focusout`, `resize`, `matchMedia`) và 2 `MutationObserver` trên `document.documentElement` & `document.body` (dòng 3457–3501) nhưng **không bao giờ gỡ bỏ**.
   - **Giải pháp bắt buộc:** Bổ sung `disposeGlassEngine()` trong `engine.ts`: hủy toàn bộ `views`, xóa texture/program/buffer, gỡ sạch event listener & `MutationObserver`, gọi `gl.getExtension('WEBGL_lose_context')?.loseContext()`, xóa canvas và đặt `engine = undefined`.
2. **Xung đột với Trình phát video (`WatchClient` / `WatchPartyClient`):**
   - Cả `WatchClient.js` (dòng 475) và `WatchPartyClient.js` (dòng 1485) đều đã có `data-glass-lite=""`, nhưng Header và Sidebar bên ngoài vẫn chạy WebGL2 trên Desktop.
   - **Nguyên tắc bắt buộc:** Live switch theme **CHỈ** đổi thuộc tính `data-theme` trên `<html>` + cập nhật React Context. Tuyệt đối **không dùng `key={theme}`** bọc quanh `{children}` hay player (tránh remount làm mất đoạn video HLS đang phát hoặc đứt kết nối Watch Party).
3. **Layout Shift (CLS) & Mobile Performance:**
   - Trên Mobile (`< 768px`), `shouldSkipWebGLGlass()` đã tắt WebGL2 từ gốc nên live switch trên Mobile rất mượt nếu giữ cố định kích thước khung layout (`--app-header-height`, `--rail-offset`, `.watch-frame`, chiều cao Mobile Bottom Dock) giữa cả 3 theme.

---

## PHẦN 2: ĐỀ XUẤT KIẾN TRÚC TRIỂN KHAI & LỘ TRÌNH CHIA BATCH

### Kiến trúc 3 tầng đề xuất

#### 1. Tầng Dữ liệu, Cookie & SSR
- **Registry theme (`src/lib/theme.js`):** Chuẩn hóa `THEMES = ['liquid-glass', 'netflix', 'retro-80s']` kèm metadata (tên hiển thị, mô tả, màu preview) để dễ mở rộng thêm theme mới.
- **MongoDB Atlas (`src/lib/siteSettings.js`):** Collection `site_settings`, document `{ _id: 'global', defaultTheme: 'liquid-glass', updatedAt, updatedBy }`.
- **Caching:** `getDefaultTheme()` dùng `unstable_cache` (TTL 300s, tag `'site-settings'`). Khi Admin cập nhật qua `PATCH /api/admin/settings`, gọi `revalidateTag('site-settings')`.
- **Client Priority & Zero-FOUC:**
  - Lưu lựa chọn user ở Cookie `uyn_theme` (`Path=/; Max-Age=31536000; SameSite=Lax`) + `localStorage.uyn_theme` (ưu tiên cao nhất; hỗ trợ reset về mặc định hệ thống).
  - Inline pre-hydration `<script>` trong `src/app/layout.js` áp `document.documentElement.dataset.theme` trước first paint.

#### 2. Tầng Tách Bundle (`src/components/theme/`) & Dọn WebGL2
- Tạo bộ adapter mỏng: `ThemeButton`, `ThemeCard`, `ThemeTabs`, `ThemeButtonGroup`, `ThemeDropdownMenu`, `ThemeInput`, `ThemeSelect`, `ThemeDialog`, `ThemeActionButton`, `ThemeToaster`.
- **Cơ chế cô lập bundle tuyệt đối:**
  - Khi `theme !== 'liquid-glass'` (hoặc Mobile `< 768px`): render component HTML/Tailwind thuần (~1KB), **không hề gọi `import('@/components/liquid-glass/...')`** → trình duyệt **không tải chunk WebGL2**.
  - Khi `theme === 'liquid-glass'` (Desktop): render wrapper dùng `next/dynamic(..., { ssr: false })` tải động từ `src/components/liquid-glass/*`.
  - Khi user chuyển từ `liquid-glass` → `netflix` / `retro-80s`: `ThemeProvider` gọi `disposeGlassEngine()` (nếu engine từng được nạp) để giải phóng hoàn toàn WebGL2 context, GPU textures và toàn bộ listeners.
- Tách hàm `toast()` ra `src/lib/toastStore.js` (0 phụ thuộc WebGL2) để cả 3 theme dùng chung 1 API thông báo.

#### 3. Tầng Design Tokens & Theme Switcher
- **Bộ biến CSS chuẩn (`src/app/themes.css` import vào `src/app/globals.css`):**
  - `:root[data-theme="liquid-glass"]`: Nền `#050505`, bề mặt kính trong/mờ, bo góc `17px / 28px / 9999px`, accent `#ffffff`, bật `.mobile-liquid-glass`.
  - `:root[data-theme="netflix"]`: Nền `#141414`, surface `#181818` / `#222222`, accent đỏ điện ảnh `#E50914` (hover `#F40612`), bo góc sắc gọn `4px–8px`, không `backdrop-blur` thừa, Header phẳng gradient đen chuẩn rạp Netflix.
  - `:root[data-theme="retro-80s"]`: Nền `#090414` (deep synthwave), surface `#130a26`, accent Neon Magenta `#ff2a85` + Cyan `#00f0ff` + Yellow `#ffe600`, bo góc `0px–2px`, viền pixel/neon sắc nét, font `Chakra Petch` + `JetBrains Mono` (hỗ trợ tiếng Việt), hiệu ứng scanline CRT siêu nhẹ (`opacity: 0.06`, `pointer-events: none`, loại trừ `.watch-frame`).
- **Vị trí Theme Switcher:**
  - **Desktop:** Nút icon Palette gọn trên **Header** (cạnh nút Thông báo) mở dropdown chọn nhanh 3 theme (hoạt động cho cả khách chưa đăng nhập), đồng thời hiển thị thêm trong `UserMenu`.
  - **Mobile:** Nút icon Palette gọn (touch target 44×44px) trên **Header** (cạnh WatchParty/Thông báo) để đổi theme 1 chạm mà không làm chật thanh Bottom Dock 5 mục.

---

### Lộ trình triển khai theo từng Batch

| Batch | Mục tiêu | File tạo mới / chỉnh sửa dự kiến | Kiểm chứng |
| :--- | :--- | :--- | :--- |
| **Batch 1: Tầng Dữ liệu, Cookie, Admin & ThemeProvider** | Lưu `defaultTheme` trên MongoDB Atlas, API Admin + UI cấu hình trên Admin Page, `ThemeProvider` + inline script zero-FOUC (giữ nguyên ISR). | **Mới:** `src/lib/theme.js`, `src/lib/siteSettings.js`, `src/app/api/admin/settings/route.js`, `src/components/theme/ThemeProvider.js`, `src/components/theme/ThemeSwitcher.js`<br>**Sửa:** `src/app/layout.js`, `src/components/Providers.js`, `src/app/admin/page.js`, `src/components/Header.js` | `npm.cmd run build`, test lưu `defaultTheme` ở `/admin`, test reload 0ms FOUC & kiểm tra route `/home` vẫn giữ ISR. |
| **Batch 2: Tầng Design Tokens (`liquid-glass`, `netflix`, `retro-80s`)** | Xây dựng hệ biến CSS chuẩn cho 3 theme, tích hợp font tiếng Việt cho `retro-80s`, scope hóa `.mobile-liquid-glass` & `[data-glass-lite]`, dọn màu/bo góc hard-code trong CSS toàn cục. | **Mới:** `src/app/themes.css`<br>**Sửa:** `src/app/globals.css`, `src/app/layout.js` (load `Chakra_Petch` variable) | Chuyển qua lại 3 theme trực quan không vỡ layout, không đổi chiều cao Header/Dock, không lệch dấu tiếng Việt. |
| **Batch 3: Cô lập Bundle (`ThemeAdapter`) & WebGL2 Teardown** | Bổ sung `disposeGlassEngine()` vào `engine.ts`, tách `toastStore.js`, tạo bộ `Theme*` adapter dùng `next/dynamic` để tách hoàn toàn WebGL2 khỏi `netflix` và `retro-80s`. | **Mới:** `src/lib/toastStore.js`, `src/components/theme/index.js` + các adapter (`ThemeButton`, `ThemeCard`, `ThemeTabs`, `ThemeDropdownMenu`, `ThemeInput`, `ThemeSelect`, `ThemeDialog`, `ThemeActionButton`, `ThemeButtonGroup`, `ThemeToaster`)<br>**Sửa:** `src/components/liquid-glass/engine.ts`, `src/components/liquid-glass/glass-toast.tsx`, `src/components/Providers.js` | `npm.cmd run build`, verify bằng DevTools Network: tải trang ở theme `netflix` / `retro-80s` **0 request** tải chunk WebGL2; live switch từ `liquid-glass` → `netflix` giải phóng WebGL context. |
| **Batch 4: Di chuyển App Shell & Các trang chính sang `ThemeAdapter`** | Thay import trực tiếp `liquid-glass/*` bằng `src/components/theme` và chuẩn hóa token màu/bo góc cho Header, Sidebar, Footer, Trang chủ, Danh sách, Tìm kiếm, Chi tiết phim. | **Sửa:** `Header.js`, `Sidebar.js`, `Footer.js`, `SearchBox.js`, `HeroSlider.js`, `MovieCard.js`, `MovieSection.js`, `ContinueWatching.js`, `IOSInstallPrompt.js`, `HomePageClient.js`, `DanhSachClient.js`, `MovieDetailClient.js`, `search/page.js`, `src/app/page.js`, `not-found.js` | Kiểm tra toàn bộ trang chính trên 3 theme (Desktop + Mobile). |
| **Batch 5: Trang Xem phim, Phòng xem chung, Tài khoản & Audit cuối** | Di chuyển nốt cụm Watch, Watch Party, Auth/Account/History/Admin sang `ThemeAdapter` & CSS tokens; kiểm tra live switch khi đang phát video không reload player và không leak bộ nhớ. | **Sửa:** `WatchClient.js`, `WatchPartyClient.js`, `src/components/watch/*`, `src/components/watch-party/*`, `account/page.js`, `history/page.js`, `leaderboard/page.js`, `login/page.js`, `register/page.js`, `help/page.js`, `admin/users/page.js`, `admin/history/page.js` | `npm.cmd run build`, `node --test tools/*.test.mjs`, test live-switch trong lúc phát video HLS & Watch Party trên Desktop + Mobile. |
