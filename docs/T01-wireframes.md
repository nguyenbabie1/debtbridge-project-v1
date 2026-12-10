# T01 — Bộ Wireframe 8 Màn hình Cốt lõi (DebtBridge MVP v1.0)

- **Định hướng giao diện (UI/UX):** Phong cách **Fintech & Thiện nguyện Minh bạch** — sạch sẽ, tin cậy, ưu tiên đọc hiểu nhanh số liệu và trạng thái xác minh.
- **Responsive:** Hỗ trợ Desktop (≥ 1024px) và Mobile (375px–768px, form KYC, thẻ hồ sơ, bảng sao kê, modal QR).
- **Hệ màu đề xuất:** Xanh Navy tin cậy (`#0F172A` / `#1E3A8A`), Xanh ngọc minh bạch (`#0D9488` cho huy hiệu `Đã xác minh KYC` & thanh tiến độ), Cam hổ phách (`#D97706` cho trạng thái `PENDING` / `Cảnh báo`), Đỏ (`#DC2626` cho `REJECTED` / `Bị khóa` / `Cờ rủi ro`).

---

## Màn hình 1: Đăng ký / Đăng nhập & Thanh điều hướng (Header)

```text
+-------------------------------------------------------------------------+
| [Logo DebtBridge]   Khám phá hồ sơ   Tạo hồ sơ   | [Huy hiệu KYC] [User]|
+-------------------------------------------------------------------------+
|                                                                         |
|                  +-----------------------------------+                  |
|                  |       ĐĂNG KÝ TÀI KHOẢN           |                  |
|                  |-----------------------------------|                  |
|                  | Chọn vai trò của bạn:             |                  |
|                  | (o) Người giúp đỡ (DONOR)         |                  |
|                  | ( ) Người cần giúp đỡ (RECIPIENT) |                  |
|                  |                                   |                  |
|                  | Email:        [_________________] |                  |
|                  | Số điện thoại:[_________________] |                  |
|                  | Mật khẩu:     [_________________] |                  |
|                  |                                   |                  |
|                  |       [   ĐĂNG KÝ NGAY   ]        |                  |
|                  | Đã có tài khoản? Đăng nhập        |                  |
|                  +-----------------------------------+                  |
+-------------------------------------------------------------------------+
```

- **Huy hiệu KYC trên Header (khi đã đăng nhập):**
  - `UNVERIFIED` → Badge xám **"Chưa xác minh KYC"** (bấm vào đi tới Màn hình 4).
  - `PENDING` → Badge vàng **"Đang chờ duyệt KYC"**.
  - `APPROVED` → Badge xanh **"Đã xác minh KYC ✓"**.
  - `REJECTED` → Badge đỏ **"KYC bị từ chối — Nộp lại"**.

---

## Màn hình 2: Trang chủ Khám phá Hồ sơ Công khai (`/` — F05)

```text
+-------------------------------------------------------------------------+
| [Logo DebtBridge]   Khám phá   Tạo hồ sơ   Hồ sơ của tôi  | [KYC Badge] |
+-------------------------------------------------------------------------+
| HERO: "Kết nối minh bạch — Chung tay gỡ khó"                            |
| [Tổng tiền đã hỗ trợ: 1.25 tỷ đ] [Hồ sơ hoàn thành: 42] [100% KYC]      |
+-------------------------------------------------------------------------+
| Tìm kiếm: [Nhập từ khóa...]  Danh mục: [Tất cả v]  Sắp xếp: [Gấp nhất v]|
+-------------------------------------------------------------------------+
| +----------------------+ +----------------------+ +-------------------+ |
| | [Ảnh chứng từ mờ]    | | [Ảnh chứng từ mờ]    | | [Ảnh chứng từ mờ] | |
| | [✓ Đã xác minh KYC]  | | [✓ Đã xác minh KYC]  | | [✓ Đã xác minh]   | |
| | Viện phí phẫu thuật  | | Trả nợ ngân hàng     | | Học phí kỳ cuối   | |
| | Nguyễn Văn A (Q.7)   | | Trần Thị B (Hà Nội)  | | Lê Văn C (Đà Nẵng)| |
| | [########--] 80%     | | [####------] 40%     | | [##########] 100% | |
| | 40tr / 50tr VNĐ      | | 20tr / 50tr VNĐ      | | Đã hoàn thành     | |
| | Còn 5 ngày  [Chi tiết]| | Còn 12 ngày [Chi tiết]| | [Xem sao kê]     | |
| +----------------------+ +----------------------+ +-------------------+ |
+-------------------------------------------------------------------------+
```

- **Quy tắc hiển thị:** Chỉ hiển thị hồ sơ `APPROVED_PUBLIC` và `COMPLETED`. Mọi thông tin SĐT/CCCD/số nhà đều đã được Backend che tự động.

---

## Màn hình 3: Chi tiết Hồ sơ, Đóng góp VietQR & Sao kê Công khai (`/requests/:id` — F06, F07)

```text
+-------------------------------------------------------------------------+
| < Quay lại danh sách                           [⚑ Báo cáo bất thường]   |
+---------------------------------------------+---------------------------+
| CỘT TRÁI (65%)                              | CỘT PHẢI — ĐÓNG GÓP (35%) |
| [✓ Đã xác minh KYC] [Danh mục: Viện phí]    | Tiến độ: 40.000.000 đ     |
| Tiêu đề: Hỗ trợ viện phí phẫu thuật tim     | Mục tiêu: 50.000.000 đ    |
| Người nhận: Nguyễn Văn A · 091***6789       | [############---] 80%     |
| Khu vực: Quận 7, TP.HCM · Hạn: 25/12/2026   | Còn thiếu: 10.000.000 đ   |
|                                             |---------------------------|
| --- Câu chuyện & Hoàn cảnh ---              | Chọn nhanh mức đóng góp:  |
| (Nội dung chi tiết hoàn cảnh...)            | [100k] [500k] [1tr] [5tr] |
|                                             | Hoặc nhập số tiền:        |
| --- Chứng từ đã thẩm định ---               | [ 2.000.000         VNĐ ] |
| [Ảnh hóa đơn 1] [Giấy xác nhận 2] [PDF]     | Lời nhắn: [Chúc mau khỏe] |
|                                             | [   ĐÓNG GÓP NGAY (QR)  ] |
| --- Tab: [Sao kê minh bạch (28)] [Bình luận]| * Nếu chưa KYC & tổng >   |
| | Thời gian | Mạnh thường quân | Số tiền  | |   10tr -> tự chuyển KYC   |
| | 10/12 14:02| Phạm Minh D     | +500.000đ| +---------------------------+
| | 10/12 13:45| Ẩn danh         | +1.000.000|                            |
+---------------------------------------------+---------------------------+
```

- **Modal Thanh toán VietQR Sandbox:** Khi bấm `ĐÓNG GÓP NGAY (QR)`:
  - Nếu chạm trần 10 triệu (`KYC_LIMIT_EXCEEDED`) → Hiện hộp thoại giải thích quy định chống rửa tiền và nút **[Xác minh KYC ngay]** chuyển sang Màn hình 4 kèm `?returnUrl=/requests/:id`.
  - Nếu hợp lệ → Hiện mã **VietQR**, số tiền, mã nội dung chuyển khoản duy nhất (`DB-REQ12-8891`), bộ đếm ngược 15 phút và nút **[Giả lập Webhook Thành công (Sandbox)]** (chỉ bật ở môi trường dev/staging) để cập nhật tiến độ & bảng sao kê ngay lập tức.
- **Modal Báo cáo vi phạm:** Chọn lý do (*Nghi giả mạo chứng từ / Đã trả nợ ngoài đời / Thông tin sai sự thật*) + mô tả ngắn.

---

## Màn hình 4: Form Nộp KYC Dùng chung (`/kyc` — F02)

```text
+-------------------------------------------------------------------------+
| XÁC MINH DANH TÍNH (KYC) — DÙNG CHUNG CHO NGƯỜI NHẬN & MẠNH THƯỜNG QUÂN |
| Trạng thái hiện tại: [CHƯA XÁC MINH]  (hoặc [BỊ TỪ CHỐI: Ảnh mờ])       |
+-------------------------------------------------------------------------+
| 1. Thông tin định danh & Tài khoản ngân hàng                            |
|    Họ và tên thật (khớp CCCD & TK ngân hàng): [_______________________] |
|    Số CCCD (12 số):                           [_______________________] |
|    Tên ngân hàng:                             [Vietcombank          v]  |
|    Số tài khoản ngân hàng:                    [_______________________] |
|                                                                         |
| 2. Tải lên 3 ảnh xác thực (Lưu riêng tư, chỉ Admin thẩm định)           |
|    Mã xác thực hôm nay: [  DB-1012-7K9P  ] (Ghi ra giấy khi chụp selfie)|
|    +-----------------+  +-----------------+  +-----------------------+  |
|    | CCCD Mặt trước  |  |  CCCD Mặt sau   |  | Selfie cầm CCCD + Mã  |  |
|    |  [+ Chọn ảnh]   |  |  [+ Chọn ảnh]   |  |     [+ Chọn ảnh]      |  |
|    +-----------------+  +-----------------+  +-----------------------+  |
|                                                                         |
|    [  GỬI HỒ SƠ XÁC MINH KYC  ]                                         |
+-------------------------------------------------------------------------+
```

- **Trạng thái `PENDING`:** Khóa form chỉnh sửa, hiện thông báo *"Hồ sơ KYC đang chờ kiểm duyệt viên đối chiếu (thời gian dự kiến < 24h)"*.
- **Trạng thái `REJECTED`:** Hiện banner đỏ ghi rõ lý do từ chối của Admin và cho phép nộp lại.

---

## Màn hình 5: Tạo Hồ sơ Kêu gọi (`/requests/new` — F03)

### Trạng thái A — Bị khóa (`kyc_status != APPROVED`)
```text
+-------------------------------------------------------------------------+
|  [🔒] TÍNH NĂNG TẠO HỒ SƠ ĐANG BỊ KHÓA                                  |
|  Để bảo vệ cộng đồng khỏi lừa đảo, bạn cần hoàn tất Xác minh Danh tính  |
|  (KYC) và được Admin duyệt trước khi gửi hồ sơ kêu gọi hỗ trợ.          |
|                                                                         |
|  Trạng thái KYC hiện tại: [UNVERIFIED / PENDING / REJECTED]             |
|                     [  ĐI ĐẾN TRANG XÁC MINH KYC  ]                     |
+-------------------------------------------------------------------------+
```

### Trạng thái B — Đã mở khóa (`kyc_status == APPROVED`)
```text
+-------------------------------------------------------------------------+
| TẠO HỒ SƠ HỖ TRỢ TRẢ NỢ / HOÀN CẢNH KHÓ KHĂN      [✓ Đã xác minh KYC]   |
+-------------------------------------------------------------------------+
| Loại hồ sơ:     (o) Trả nợ hợp pháp (Ngân hàng/Viện phí/Học phí)        |
|                 ( ) Hoàn cảnh khó khăn đột xuất                         |
| Danh mục:       [Viện phí / Điều trị y tế            v]                 |
| Tiêu đề:        [_____________________________________________________] |
| Số tiền cần hỗ trợ (VNĐ): [_________________]  Hạn chót: [dd/mm/yyyy]   |
| Mô tả chi tiết hoàn cảnh & kế hoạch trả nợ:                             |
| [_____________________________________________________________________] |
|                                                                         |
| Tải lên chứng từ gốc (Hợp đồng vay, hóa đơn viện phí - PDF/JPG/PNG):    |
| [ + Kéo thả hoặc chọn nhiều file chứng từ ]                             |
|                                                                         |
| [x] Tôi cam kết thông tin trung thực và không thuộc nợ cờ bạc/tín dụng  |
|     đen.                           [  GỬI HỒ SƠ CHỜ THẨM ĐỊNH  ]        |
+-------------------------------------------------------------------------+
```

---

## Màn hình 6: Hồ sơ của tôi (`/my-requests` — F03, F07)

```text
+-------------------------------------------------------------------------+
| HỒ SƠ CỦA TÔI                                    [+ Tạo hồ sơ mới]      |
+-------------------------------------------------------------------------+
| | Tiêu đề hồ sơ          | Mục tiêu | Tiến độ | Trạng thái     | Hành động|
| |------------------------|----------|---------|----------------|----------|
| | Viện phí phẫu thuật    | 50tr     | 100%    | COMPLETED      | [Up biên lai tất toán]|
| | Hỗ trợ học phí HK2     | 12tr     | 0%      | NEED_MORE_INFO | [Bổ sung chứng từ]    |
| |                        |          |         | (Lý do: Thiếu giấy báo học phí)|
+-------------------------------------------------------------------------+
```

---

## Màn hình 7: Admin — Hàng đợi Duyệt KYC & Đối chiếu Chủ TK (`/admin/kyc` — F02)

```text
+-------------------------------------------------------------------------+
| ADMIN PORTAL | Tổng quan | [Duyệt KYC (4)] | Duyệt hồ sơ | Audit Logs   |
+----------------------------+--------------------------------------------+
| DANH SÁCH CHỜ DUYỆT (4)    | CHI TIẾT ĐỐI CHIẾU KYC #104                |
| > Nguyễn Văn A (RECIPIENT) | Họ tên khai báo:   Nguyễn Văn A            |
|   Trần Thị B   (DONOR)     | CCCD (4 số cuối):  ********8912 (Không trùng)|
|   Lê Minh C    (RECIPIENT) | Ngân hàng / STK:   Vietcombank - 0123456789|
|                            | Mã xác thực ngày:  DB-1012-7K9P            |
|                            |--------------------------------------------|
|                            | ẢNH GIẤY TỜ (Signed URL - Hết hạn sau 9:42)|
|                            | [CCCD Trước]  [CCCD Sau]  [Selfie + Mã]    |
|                            |--------------------------------------------|
|                            | Checklist đối chiếu:                       |
|                            | [ ] Ảnh CCCD rõ nét, không chỉnh sửa       |
|                            | [ ] Tên trên CCCD khớp Chủ TK ngân hàng    |
|                            | [ ] Khuôn mặt selfie & mã ngày trùng khớp  |
|                            | Lý do (bắt buộc nếu từ chối): [__________] |
|                            | [ ✓ DUYỆT KYC ]        [ ✕ TỪ CHỐI KYC ]   |
+----------------------------+--------------------------------------------+
```

---

## Màn hình 8: Admin — Thẩm định Hồ sơ, Cảnh báo Rủi ro & Audit Logs (`/admin/requests` & `/admin/dashboard` — F04, F08)

```text
+-------------------------------------------------------------------------+
| ADMIN DASHBOARD                                                         |
| [Tổng hỗ trợ: 1.25 tỷ] [Hoàn thành: 42] [Đã KYC: 186] [Cảnh báo rủi ro: 3]|
+----------------------------+--------------------------------------------+
| HÀNG ĐỢI HỒ SƠ & CẢNH BÁO  | THẨM ĐỊNH HỒ SƠ #209                       |
| [! Cờ rủi ro] Hồ sơ #209   | CỜ RỦI RO TỰ ĐỘNG:                         |
|   Hồ sơ #210 (PENDING)     |  [!] Số tiền vượt ngưỡng 150tr             |
| [⚑ 5 báo cáo] Hồ sơ #198   |  [!] Trùng STK với hồ sơ đã đóng trước đó  |
|                            |--------------------------------------------|
|                            | Chứng từ đính kèm: [Hợp đồng.pdf] [Sao kê] |
|                            | Ghi chú / Lý do gửi người tạo: [_________] |
|                            | [✓ Duyệt công khai] [↺ Yêu cầu bổ sung]    |
|                            | [✕ Từ chối]         [⚑ Ẩn hồ sơ]           |
+----------------------------+--------------------------------------------+
| TRA CỨU NHẬT KÝ KIỂM DUYỆT (audit_logs)                                 |
| Lọc: [Tất cả hành động v] [Admin v] [Từ ngày - Đến ngày]                |
| | Thời gian   | Admin     | Hành động        | Đối tượng | Lý do/Chi tiết|
| | 10/12 14:10 | admin01   | APPROVE_KYC      | user#104  | Khớp CCCD/STK |
| | 10/12 13:55 | system    | AUTO_FLAG_HIDDEN | req#198   | Đạt 5 báo cáo |
+-------------------------------------------------------------------------+
```
