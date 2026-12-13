# UYNFLIX — BÁO CÁO AUDIT NỀN TẢNG `.TSX`, LIQUID GLASS UI & UX/UI (PHASE 1)

> **Ngày kiểm tra:** 13/12/2026 · **Phạm vi:** Toàn bộ Web Uynflix (`Next.js 16` + `React 19` + `Tailwind CSS v4`) · **Tham chiếu:** `https://liquidglass.onemorethink.dev/docs/` (v3.4)

---

## 1. Trạng thái nền tảng `.tsx` & Đối chiếu 1:1 với Docs

### A. Cấu hình dự án (`.tsx` ↔ `.js`)
- **`tsconfig.json`:** Đã bật `"jsx": "react-jsx"`, `"allowJs": true`, `"target": "ES2022"`, alias `"@/*": ["./src/*"]`.
- **`package.json`:** Đã cài `react@19.2.4`, `tailwindcss@^4`, `typescript`, `@ui-sdk/core@0.1.0-beta.13`, `@ui-sdk/react@0.1.0-beta.13`.
- **Xác nhận tương thích:** Next.js 16 (Turbopack) đang import trực tiếp component `.tsx` gốc vào 17 file `.js` hiện tại và `npm.cmd run build` pass **0 lỗi TS** — **không cần refactor toàn bộ codebase sang `.tsx`**.
- **2 điểm cần chốt ở Batch 0:**
  1. Xóa `jsconfig.json` cũ (đang tồn tại song song với `tsconfig.json`).
  2. Tạo barrel export `src/components/liquid-glass/index.ts` và cài bổ sung các component `.tsx` gốc còn thiếu từ `shadcn@4.24.1`.

### B. Đối chiếu 1:1 với `liquidglass.onemorethink.dev/docs/`

| Nhóm | Component | Đường dẫn / Registry | Hiện trạng |
| :--- | :--- | :--- | :--- |
| **Đã cài bản gốc `.tsx` & đang dùng (7)** | `GlassButton`, `GlassTabs`, `GlassButtonGroup`, `GlassCard`, `GlassSelect`, `GlassInput`, `GlassAccordion` | `src/components/liquid-glass/` | Đang chạy WebGL2 ổn định; một số chỗ bị rule CSS cũ đè chiều cao (`globals.css`). |
| **Đã cài bản gốc `.tsx`, chưa dùng (2)** | `GlassBadge`, `GlassPopover` | `src/components/liquid-glass/` | Chưa gắn vào UI (`GlassPopover` phù hợp thay dropdown Thông báo ở Header). |
| **Chưa cài nhưng Uynflix cần (4)** | `GlassToaster`, `GlassDropdownMenu`, `GlassDialog`, `GlassActionButton` | `toast.json`, `dropdown-menu.json`, `dialog.json`, `action-button.json` | Cần cài ở Batch 0 để thay toast/dropdown/modal/submit tự chế. |
| **Chưa cần cài (tránh kéo `three`)** | `RangeSlider`, `Switch`, `Checkbox`, `GlassDateReel` | `controls/` | Không bắt buộc cho luồng xem phim hiện tại, giữ bundle nhẹ. |

---

## 2. Bảng hiện trạng độ liền mạch & UX/UI

| Màn hình / Component | Đường dẫn | Hiện trạng | Vấn đề UX/UI & Lệch style phát hiện |
| :--- | :--- | :--- | :--- |
| **Header & SearchBox** | `src/components/Header.js`, `src/components/SearchBox.js`, `src/components/SecretChat.js` | Bản gốc + CSS giả | Dropdown Thông báo & Tài khoản đang bật/tắt bằng `useState` + `GlassCard` thô (thiếu hiệu ứng mở/đóng liền khối từ nút như `GlassPopover` / `GlassDropdownMenu`). `SecretChat.js` vẫn dùng CSS cũ. |
| **Sidebar Desktop & Mobile Dock** | `src/components/Sidebar.js` | CSS giả (`.clear-glass`) | Lệch bo góc (`21px`/`20px`) và sắc độ với Header. Mobile bottom dock thiếu lối vào nhanh **Lịch sử xem** (Desktop có nhưng Mobile lại đưa nút Đăng xuất ra dock). |
| **Hero Slider** | `src/components/HeroSlider.js`, `src/app/globals.css` | Bản gốc + **Lệch CSS** | `.hero-pause` ép `min-height: 44px` đè lên `GlassButton size="sm"` (`32px`) làm méo tỉ lệ lens WebGL2. Nút prev/next Swiper vẫn dùng CSS cũ. |
| **Trang chủ & Phim đang xem** | `src/app/(main)/home/HomePageClient.js`, `src/components/ContinueWatching.js` | Bản gốc + CSS giả | Nút `X` xóa phim ở `ContinueWatching` vẫn là `.clear-glass .glass-action` cũ, thiếu phản hồi toast khi xóa. |
| **Trang Danh sách** | `src/app/(main)/danh-sach/page.js` | Bản gốc + CSS giả | Đã có `GlassSelect` chọn danh mục, nhưng bộ lọc quốc gia (`<details>`) và nút phân trang `Trước / Sau / số trang` vẫn là CSS cũ, lệch chiều cao & bo góc. |
| **Thể loại & Quốc gia** | `src/app/(main)/category/[slug]/page.js`, `src/app/(main)/country/[slug]/page.js` | **Chưa có** (CSS cũ) | Tab `Tất cả / Phim Bộ / Phim Lẻ` và phân trang vẫn dùng `.glass-surface` cũ, chưa đồng bộ với `/danh-sach`. |
| **Tìm kiếm** | `src/app/(main)/search/page.js` | Bản gốc + CSS cũ | Thanh tìm kiếm đã chuẩn hàng 48px (`GlassInput lg` + `GlassButton lg`), nhưng cụm phân trang bên dưới vẫn là CSS cũ. |
| **Chi tiết phim** | `src/app/(main)/movie/[slug]/MovieDetailClient.js` | Bản gốc + **Lỗi CSS đè** | Rule `.watch-episode-controls button { min-height: 44px }` trong `globals.css` đè lên chiều cao `GlassTabs size="sm"` (`28px`) làm lệch lens chọn nguồn phát. Nút phân đoạn tập (`1-40`, `41-80`) là CSS thường. |
| **Trang Xem phim (Watch)** | `src/components/watch/WatchTabs.js`, `src/components/watch/WatchRightEpList.js` | Bản gốc + CSS giả + **Lỗi CSS đè** | Bị cùng lỗi `.watch-episode-controls button` ép `44px` đè lên `GlassTabs`. Ngay cạnh `GlassTabs` chọn Provider là dropdown chọn Server tự chế bằng `.glass-surface` cũ (lệch 2 ngôn ngữ UI trên 1 hàng). `WatchRightEpList` vẫn dùng `<select>` native. |
| **Metadata & Chia sẻ** | `src/components/watch/WatchMetadata.js` | **Chưa có** (CSS giả) | Nút `Chia sẻ` là `<button>` thường; toast copy link là `<div>` CSS `backdrop-blur-2xl` tự chế (dễ chồng lên bottom dock trên mobile). |
| **Tài khoản & Đăng nhập/Đăng ký** | `src/components/UserMenu.js`, `src/app/(main)/login/page.js`, `src/app/(main)/register/page.js` | Bản gốc + CSS giả | `UserMenu` dùng nút thường (`Đăng xuất`, `Đăng nhập`, `Đăng ký`). Form Login/Register bọc `.glass-surface` cũ thay vì panel tối chuẩn; nút submit chưa dùng `GlassActionButton`. |
| **PWA Prompt & Lịch sử** | `src/components/IOSInstallPrompt.js`, `src/app/(main)/history/page.js` | CSS giả / Một phần | `IOSInstallPrompt` dùng `.glass-surface` + nút thường. Trang `history` còn nút phân trang và nút `X` chưa đồng bộ + thiếu `toast()` báo trạng thái xóa. |

---

## 3. Quy chuẩn đồng bộ (Design System Rules)

### A. Phân tầng chất liệu (bám sát `layout.md` của docs)
1. **Tầng 1 — Kính trong WebGL2 (`material="clear"`):**
   - Chỉ dùng cho control nằm **trên ảnh/backdrop có màu hoặc chuyển động**: nút CTA trên Welcome (`/`), HeroSlider, nút `Quay lại` trên backdrop trang Chi tiết phim, nút `Thử nguồn HLS` trên khung player.
2. **Tầng 2 — Kính màu WebGL2 (`material="tinted"`):**
   - Dùng cho control nằm **trên nền tối phẳng**:
     - CTA chính duy nhất mỗi màn hình: `bg-white text-black`.
     - Nút phụ, thanh thể loại, `GlassTabs`, `GlassButtonGroup`, `GlassSelect`: `bg-white/10 text-white`.
3. **Tầng 3 — Kính mờ nổi WebGL2 (`GlassPopover`, `GlassDropdownMenu`, `GlassDialog`, `GlassToaster`, `GlassCard`):**
   - Dùng cho bề mặt nổi chứa văn bản (menu Tài khoản, Thông báo, gợi ý Tìm kiếm, hộp thoại cài app, Toast) để giữ độ tương phản chữ sắc nét trên mọi backdrop.
4. **Tầng 4 — Bề mặt phẳng có viền sáng (KHÔNG dùng WebGL2):**
   - Sidebar, khung Aside trang Watch, thẻ `MovieCard`, khung danh sách tập, card `ContinueWatching` và các trang tĩnh (`about`, `terms`, `disclaimer`, `contact`): dùng chung hệ token nền `#121212` / `bg-white/[0.04]`, viền sáng `border-white/12`, bo góc thống nhất (`rounded-2xl` cho panel/card, `rounded-full` cho pill control).

### B. Quy chuẩn kích thước, tương phản & hiệu năng WebGL2
- **Một chiều cao mỗi hàng:** Hàng có `GlassSelect` / `GlassInput lg` dùng `48px` (`size="lg"`); hàng nút/tab chuẩn dùng `40px` (`size="md"`); cụm phụ gọn dùng `32px` (`size="sm"`).
- **Khoảng cách tối thiểu >= `8px` (`gap-2` / `gap-3`)** giữa các nút kính độc lập để không dính hiệu ứng gel ngoài ý muốn.
- **Gỡ rule CSS đè kích thước:** Không ép `min-height: 44px` lên `button` bên trong `GlassTabs` / `GlassButton`; bảo đảm touch target mobile >= `44px` bằng `size="lg"` hoặc padding hợp lý.
- **Giới hạn WebGL2:** Tuyệt đối **không gắn WebGL2 cho từng `MovieCard` hoặc hàng chục nút tập phim**; giới hạn khoảng 6–10 bề mặt WebGL2 hiển thị đồng thời trong viewport.

---

## 4. Kế hoạch triển khai theo Batch

### Batch 0 — Nền tảng `.tsx` & Bộ component gốc
- Xóa `jsconfig.json` dư thừa, tạo `src/components/liquid-glass/index.ts`.
- Cài 4 component `.tsx` còn thiếu qua `npx shadcn@4.24.1 add`: `toast`, `dropdown-menu`, `dialog`, `action-button`.
- Gắn `<GlassToaster />` vào `src/components/Providers.js`.
- Dọn các rule CSS xung đột chiều cao trong `src/app/globals.css` (`.watch-episode-controls button`, `.hero-pause`).
- **Kiểm chứng:** `npm.cmd run build`.

### Batch 1 — Shared UI (Header, Sidebar/Dock, Search, Dropdown, Toast, Dialog)
- Nâng cấp `Header.js` dùng `GlassPopover` (Thông báo) & `GlassDropdownMenu` (Tài khoản), đồng bộ `SecretChat.js` và `UserMenu.js`.
- Đồng bộ token nền/viền/active state cho Desktop `Sidebar.js` và Mobile Bottom Dock (bổ sung lối vào nhanh `Lịch sử` cho thao tác 1 tay, đảm bảo safe-area & touch target >= 44px).
- Nâng cấp `IOSInstallPrompt.js` dùng `GlassCard` / `GlassDialog` + `GlassButton`.
- **Kiểm chứng:** `npm.cmd run build`.

### Batch 2 — Trang Chủ, Danh mục, Thể loại/Quốc gia & Tìm kiếm
- Sửa lệch chiều cao `.hero-pause` trên `HeroSlider.js`, nâng cấp nút `X` của `ContinueWatching.js` sang `GlassButton` + gọi `toast()` khi xóa phim.
- Đồng bộ bộ lọc `Tất cả / Phim Bộ / Phim Lẻ` và thanh phân trang ở `danh-sach/page.js`, `category/[slug]/page.js`, `country/[slug]/page.js`, `search/page.js` sang `GlassTabs` / `GlassButton` / `GlassSelect`.
- **Kiểm chứng:** `npm.cmd run build`.

### Batch 3 — Trang Chi tiết phim & Trang Xem phim (Detail & Watch)
- Sửa triệt để lỗi CSS đè chiều cao `GlassTabs` trên `MovieDetailClient.js` và `WatchTabs.js`.
- Chuyển dropdown chọn Server trong `WatchTabs.js` và `<select>` khoảng tập trong `WatchRightEpList.js` sang `GlassSelect` / `GlassDropdownMenu`.
- Nâng cấp `WatchMetadata.js`: nút `Chia sẻ` dùng `GlassActionButton` + `toast()` (xóa toast CSS tự chế).
- **Kiểm chứng:** `npm.cmd run build`.

### Batch 4 — Tài khoản, Auth, Loading/Empty/Error states & Kiểm chứng Mobile/Desktop
- Nâng cấp nút submit ở `login/page.js` & `register/page.js` sang `GlassActionButton`; đồng bộ panel nền tối + viền sáng cho `account`, `history`, `about`, `terms`, `disclaimer`, `contact`.
- Gắn `toast()` cho thao tác xóa lịch sử / báo lỗi mạng ở `history/page.js`, đồng bộ skeleton & empty state.
- **Kiểm chứng:** `npm.cmd run build`, `node --test tools/*.test.mjs`, và kiểm tra trực quan Desktop + Mobile trên localhost.
