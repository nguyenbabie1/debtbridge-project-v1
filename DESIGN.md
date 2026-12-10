# DESIGN.md — Hệ thống Thiết kế Giao diện DebtBridge (v1.0)

> **Tôn chỉ thẩm mỹ:** *Minh bạch như Fintech · Ấm áp như Cộng đồng · Chặt chẽ như Ngân hàng.*  
> Tài liệu này là nguồn chuẩn duy nhất (Single Source of Truth) cho màu sắc, typography, spacing, component và responsive của ứng dụng **DebtBridge** (`React 19 + Vite + Tailwind CSS v4`).

---

## 1. Chọn Bảng màu Chủ đạo (3 Phương án để bạn chọn)

> **Trạng thái hiện tại:** **ĐÃ CHỐT Phương án 1 — Fintech Trust (`#0D9488` + `#0F172A` + `#F8FAFC`)** và đã nạp token vào `frontend/src/index.css`.

### Phương án 1 (Khuyến nghị): **Fintech Trust — Tin cậy & Minh bạch**
Phù hợp nhất cho nền tảng kết nối tài chính minh bạch, giúp người đóng góp yên tâm ngay từ cái nhìn đầu tiên.
- **Brand Primary (Nút chính, Header điểm nhấn):** Teal đậm `#0D9488` (Hover `#0F766E`, Light `#CCFBF1`)
- **Brand Secondary (Chữ tiêu đề, Sidebar Admin):** Deep Navy `#0F172A` (Slate 900)
- **Nền chính (Canvas):** Off-White `#F8FAFC` (Slate 50)
- **Nền thẻ (Surface):** Pure White `#FFFFFF` · Viền `#E2E8F0`
- **Chữ chính / Chữ phụ:** `#0F172A` / `#475569`

### Phương án 2: **Warm Hope — Nhân văn & Sẻ chia**
Cảm giác gần gũi, nhẹ nhàng, nhấn mạnh yếu tố cộng đồng thiện nguyện.
- **Brand Primary:** Forest Emerald `#15803D` (Hover `#166534`, Light `#DCFCE7`)
- **Brand Secondary (Điểm nhấn ấm):** Warm Amber `#D97706`
- **Nền chính (Canvas):** Warm Ivory `#FAFAF9` (Stone 50)
- **Nền thẻ (Surface):** Pure White `#FFFFFF` · Viền `#E7E5E4`
- **Chữ chính / Chữ phụ:** `#1C1917` / `#57534E`

### Phương án 3: **Modern Civic — Hiện đại & Sắc nét**
Phong cách sáng, sắc nét, tối ưu cho việc đọc bảng sao kê và quản trị dữ liệu.
- **Brand Primary:** Royal Blue `#1D4ED8` (Hover `#1E40AF`, Light `#DBEAFE`)
- **Brand Secondary:** Deep Indigo `#1E293B`
- **Nền chính (Canvas):** Crisp White `#F9FAFB`
- **Nền thẻ (Surface):** Pure White `#FFFFFF` · Viền `#E5E7EB`
- **Chữ chính / Chữ phụ:** `#111827` / `#4B5563`

---

## 2. Hệ thống Màu Ngữ nghĩa (Semantic Tokens — Dùng chung)

Đạt chuẩn tương phản **WCAG 2.1 AA (≥ 4.5:1 cho chữ thường)**.

### 2.1. Huy hiệu Trạng thái KYC (`users.kyc_status`)
| Trạng thái | Nhãn tiếng Việt | Nền (Bg) | Chữ (Text) | Viền (Border) |
|---|---|---|---|---|
| `UNVERIFIED` | Chưa xác minh KYC | `#F1F5F9` | `#475569` | `#CBD5E1` |
| `PENDING` | Đang chờ duyệt KYC | `#FEF3C7` | `#92400E` | `#FCD34D` |
| `APPROVED` | Đã xác minh KYC ✓ | `#CCFBF1` | `#115E59` | `#5EEAD4` |
| `REJECTED` | KYC bị từ chối | `#FEE2E2` | `#991B1B` | `#FCA5A5` |

### 2.2. Trạng thái Hồ sơ Kêu gọi (`cases.status`)
| Trạng thái | Nhãn hiển thị | Nền (Bg) | Chữ (Text) |
|---|---|---|---|
| `PENDING_REVIEW` | Chờ thẩm định | `#FEF3C7` | `#92400E` |
| `NEED_MORE_INFO` | Cần bổ sung chứng từ | `#FFEDD5` | `#9A3412` |
| `APPROVED_PUBLIC` | Đang kêu gọi | `#DBEAFE` | `#1E40AF` |
| `COMPLETED` | Đã hoàn thành 100% | `#DCFCE7` | `#166534` |
| `REJECTED` | Từ chối duyệt | `#FEE2E2` | `#991B1B` |
| `FLAGGED_HIDDEN` | Đang tạm ẩn (Cảnh báo) | `#FCE7F3` | `#9D174D` |

### 2.3. Vai trò Người dùng (`users.role`)
- `DONOR` (Mạnh thường quân): `#0369A1` trên nền `#E0F2FE`
- `RECIPIENT` (Người cần giúp đỡ): `#6D28D9` trên nền `#EDE9FE`
- `ADMIN` (Kiểm duyệt viên): `#0F172A` trên nền `#E2E8F0`

---

## 3. Typography (Hỗ trợ đầy đủ dấu Tiếng Việt)

- **Font chính (Heading & Body):** `Be Vietnam Pro`, fallback `system-ui, -apple-system, sans-serif` *(thiết kế tối ưu riêng cho dấu tiếng Việt, cực kỳ rõ ràng ở cỡ chữ nhỏ)*.
- **Font số liệu & mã giao dịch (Monospace):** `JetBrains Mono` + `font-variant-numeric: tabular-nums` cho:
  - Số tiền VNĐ (`50.000.000 đ`)
  - Mã nội dung chuyển khoản VietQR (`DB-REQ12-8891`)
  - 4 số cuối CCCD (`********8912`) và bảng sao kê.

### Thang cỡ chữ (Type Scale)
| Cấp độ | Size / Line-height | Weight | Sử dụng |
|---|---|---|---|
| `Display / Hero` | `36px / 44px` (Mobile `28px`) | `700` | Tiêu đề trang chủ |
| `H1` | `28px / 36px` | `700` | Tiêu đề trang chi tiết, Admin |
| `H2` | `20px / 28px` | `600` | Tiêu đề section, Modal |
| `H3 / Card Title` | `16px / 24px` | `600` | Tiêu đề thẻ hồ sơ |
| `Body` | `15px / 24px` | `400` | Nội dung câu chuyện, form |
| `Small / Meta` | `13px / 18px` | `500` | Ngày tạo, khu vực, label form |
| `Badge / Caption` | `12px / 16px` | `600` | Huy hiệu KYC, trạng thái |

---

## 4. Layout, Spacing & Bo góc

- **Grid & Container:** Max-width `1200px` (`mx-auto px-4 sm:px-6 lg:px-8`).
- **Khoảng cách chuẩn:** Bội số `4px` (`4`, `8`, `12`, `16`, `24`, `32`, `48`).
- **Bo góc (Border Radius):**
  - Input, Button: `10px` (`rounded-lg` / `rounded-[10px]`)
  - Card, Modal: `16px` (`rounded-2xl`)
  - Badge, Pill, Progress bar: `9999px` (`rounded-full`)
- **Đổ bóng (Elevation):** Mảnh, tinh tế (`0 1px 3px rgba(15, 23, 42, 0.06)` cho card; `0 12px 32px rgba(15, 23, 42, 0.12)` cho modal).
- **Layout theo vai trò:**
  - **Public / Donor / Recipient:** Top Navbar dính (`h-16`, `sticky top-0`), hiển thị rõ Logo, Menu điều hướng và **Huy hiệu KYC** ở góc phải.
  - **Admin Portal (`/admin/*`):** Sidebar trái cố định (`w-64`, thu gọn thành Drawer trên Mobile) + Topbar hiển thị số lượng hàng đợi chờ duyệt KYC & Hồ sơ.

---

## 5. Đặc tả Component Cốt lõi

1. **Button:** Chiều cao tối thiểu `44px` (đạt chuẩn chạm mobile), 4 biến thể: `Primary`, `Secondary` (viền), `Ghost`, `Danger`. Khi loading phải khóa click và hiện spinner.
2. **KYC Status Banner & Guard Card:**
   - Luôn hiển thị thanh thông báo rõ ràng khi `kyc_status != APPROVED`.
   - Khi bị khóa tạo hồ sơ (`RECIPIENT`) hoặc chạm trần 10 triệu (`DONOR`), phải có nút CTA nổi bật dẫn thẳng tới `/kyc?returnUrl=...`.
3. **Case Card (Thẻ hồ sơ):** Tỷ lệ ảnh `16:9`, góc trên trái gắn huy hiệu **"Đã xác minh KYC ✓"**, thanh tiến độ `%` bằng màu Primary, hiển thị rõ `Đã nhận / Mục tiêu` (VNĐ) và số ngày còn lại.
4. **Form Input:** Luôn có `<label>` rõ ràng, viền lỗi `#DC2626` kèm thông báo lỗi tiếng Việt ngay bên dưới ô nhập.

---

## 6. Tailwind CSS v4 Theme Token mẫu (Phương án 1)

Khi chốt bảng màu, cấu hình này sẽ được đưa trực tiếp vào `frontend/src/index.css`:

```css
@import "tailwindcss";

@theme {
  --font-sans: "Be Vietnam Pro", system-ui, -apple-system, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  --color-brand-50: #f0fdfa;
  --color-brand-100: #ccfbf1;
  --color-brand-600: #0d9488;
  --color-brand-700: #0f766e;
  --color-navy-900: #0f172a;
  --color-surface: #ffffff;
  --color-canvas: #f8fafc;
}
```
