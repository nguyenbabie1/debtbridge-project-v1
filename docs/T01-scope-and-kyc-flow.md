# T01 — Tài liệu Chốt Phạm vi MVP v1.0, Phân quyền & Sơ đồ Luồng KYC 2 Chiều

- **Dự án:** DebtBridge – Nền tảng Cộng đồng Hỗ trợ Trả nợ & Hoàn cảnh Khó khăn
- **Phiên bản:** MVP v1.0 (Khớp SRS v1.0 & Kế hoạch DebtBridge-v3)
- **Kiến trúc đã chốt:** Frontend (`React 19 + Vite + TypeScript + Tailwind CSS v4`) · Backend (`Java 17 + Spring Boot 4.2 + Flyway`) · CSDL (`PostgreSQL 16`) · Lưu trữ (`MinIO: private-kyc & public-evidence`)

---

## 1. Chốt Phạm vi MVP v1.0 vs Backlog v2.0

### 1.1. Trong phạm vi MVP v1.0 (F01 – F08)

| Mã | Nhóm tính năng | Mô tả cốt lõi |
|---|---|---|
| **F01** | Đăng ký, Đăng nhập & Phân quyền | Đăng ký Email/SĐT/Mật khẩu (BCrypt), chọn vai trò mặc định (`DONOR` hoặc `RECIPIENT`), cấp JWT (Access + Refresh Token) kèm `role` và `kyc_status`. |
| **F02** | Xác minh Danh tính 2 chiều Dùng chung (KYC) | Form nộp KYC dùng chung (Họ tên, CCCD 12 số, STK ngân hàng, Tên ngân hàng, 3 ảnh: CCCD trước/sau + selfie cầm CCCD kèm mã ngày ngẫu nhiên). Chống trùng bằng `SHA-256(cccd)`. Lưu ảnh vào `private-kyc`, Admin xem qua Signed URL hết hạn 10 phút. |
| **F03** | Tạo Hồ sơ Kêu gọi & Quản lý Hồ sơ của tôi | Khóa tuyệt đối (cả FE và BE) nếu `kyc_status != APPROVED`. Chọn loại hồ sơ (Trả nợ / Hoàn cảnh), nhập số tiền mục tiêu, hạn hỗ trợ, tải chứng từ (PDF/ảnh) và theo dõi/bổ sung chứng từ. |
| **F04** | Bộ lọc Rủi ro Tự động & Thẩm định Admin | Tự động gắn cờ rủi ro (vượt trần số tiền, trùng STK nhận, có hồ sơ chưa hoàn thành, từ khóa nợ cấm). Admin thẩm định với checklist và 3 hành động: `Duyệt công khai`, `Yêu cầu bổ sung`, `Từ chối`. Che tự động CCCD, SĐT, địa chỉ khi xuất công khai. |
| **F05** | Khám phá Hồ sơ Công khai | Danh sách hồ sơ `APPROVED_PUBLIC`, lọc theo danh mục, số tiền còn thiếu, thời hạn gấp, tìm theo từ khóa. Hiển thị huy hiệu **"Đã xác minh KYC"** và thanh tiến độ %. |
| **F06** | Đóng góp Một phần / Toàn phần & VietQR Sandbox | Chọn mức đóng góp nhanh hoặc nhập tùy ý (chặn vượt 100% mục tiêu). Kiểm tra ngưỡng `MAX_UNVERIFIED_DONATION = 10.000.000đ` với Donor chưa KYC. Sinh mã VietQR / phiên thanh toán sandbox kèm mã nội dung duy nhất & Webhook xác nhận tức thì. |
| **F07** | Sao kê Minh bạch, Biên lai Tất toán & Báo cáo Vi phạm | Công khai danh sách giao dịch `SUCCESS` theo thời gian thực; bình luận động viên; người nhận tải biên lai tất toán để Admin gắn nhãn "Đã tất toán"; cộng đồng báo cáo vi phạm (≥ 5 báo cáo từ các tài khoản khác nhau tự động ẩn sang `FLAGGED_HIDDEN`). |
| **F08** | Dashboard Quản trị & Nhật ký Kiểm duyệt (`audit_logs`) | Tổng quan KPI (tổng tiền hỗ trợ, số hồ sơ hoàn thành, số tài khoản KYC, danh sách cảnh báo rủi ro) và màn hình tra cứu `audit_logs` cho mọi thao tác duyệt/từ chối/ẩn hồ sơ. |

### 1.2. Ngoài phạm vi MVP v1.0 (Backlog v2.0 — F09)
- **F09:** Tích hợp eKYC AI/OCR đối chiếu khuôn mặt tự động, kết nối cổng thanh toán thương mại thật (production merchant) và giải ngân trực tiếp tới tổ chức tín dụng / bệnh viện / trường học.

---

## 2. Quy tắc Nghiệp vụ & Hằng số Cố định (Business Rules)

### 2.1. Hằng số Hệ thống
| Hằng số | Giá trị mặc định | Ý nghĩa |
|---|---|---|
| `MAX_UNVERIFIED_DONATION` | `10.000.000 VNĐ` | Tổng mức đóng góp tối đa của `DONOR` khi `kyc_status != APPROVED`. |
| `KYC_SIGNED_URL_TTL` | `10 phút` | Thời gian sống của Signed URL tạm thời để Admin xem ảnh CCCD trong bucket `private-kyc`. |
| `AUTO_HIDE_REPORT_THRESHOLD` | `5 tài khoản khác nhau` | Số báo cáo vi phạm hợp lệ khiến hồ sơ tự động chuyển sang `FLAGGED_HIDDEN`. |
| `MAX_SINGLE_REQUEST_AMOUNT` | `200.000.000 VNĐ` *(cấu hình được)* | Ngưỡng cảnh báo rủi ro tự động gắn cờ cho Admin kiểm tra kỹ hơn. |

### 2.2. Danh mục Loại nợ / Hoàn cảnh Hợp lệ vs Từ chối Tuyệt đối
- **Hợp lệ (Được phép xét duyệt):**
  1. `BANK_LOAN` — Nợ ngân hàng / tổ chức tín dụng hợp pháp (có hợp đồng vay & sao kê dư nợ).
  2. `MEDICAL_DEBT` — Viện phí, điều trị bệnh hiểm nghèo, tai nạn đột xuất (có giấy ra viện/hóa đơn bệnh viện).
  3. `TUITION_DEBT` — Học phí sinh viên/học sinh có hoàn cảnh khó khăn (có giấy báo học phí).
  4. `HARDSHIP_SUPPORT` — Hoàn cảnh khó khăn đột xuất khác (thiên tai, mất nguồn thu nhập chính, có xác nhận địa phương/chứng từ minh chứng).
- **Từ chối tuyệt đối (Gắn cờ tự động & khóa/từ chối):**
  - Nợ cờ bạc, cá độ bóng đá, lô đề, tài xỉu, game đổi thưởng.
  - Tín dụng đen, vay nặng lãi không có hợp đồng hợp pháp, app vay phi pháp không xác minh được chủ nợ.
  - Đầu tư tài chính rủi ro cao, tiền ảo/forex/chứng khoán thua lỗ, huy động vốn kinh doanh.

### 2.3. Quy tắc Che Dữ liệu Nhạy cảm (Data Masking — Công khai)
- **Số CCCD:** Không bao giờ trả ra API công khai (chỉ lưu `cccd_hash` SHA-256 và 4 số cuối dạng `********1234` cho Admin đối chiếu).
- **Số điện thoại:** Che giữa khi hiển thị công khai (`091***6789`).
- **Địa chỉ:** Chỉ hiển thị cấp Quận/Huyện – Tỉnh/Thành phố, ẩn số nhà/đường chi tiết.

---

## 3. Ma trận Phân quyền 4 Tác nhân (RBAC + KYC Guard)

| Chức năng / Quyền hạn | `GUEST` | `RECIPIENT` (User cần giúp) | `DONOR` (Mạnh thường quân) | `ADMIN` (Kiểm duyệt viên) |
|---|:---:|:---:|:---:|:---:|
| Xem danh sách hồ sơ `APPROVED_PUBLIC`, chi tiết & sao kê | ✅ | ✅ | ✅ | ✅ |
| Đăng ký / Đăng nhập | ✅ | ✅ | ✅ | ✅ |
| Bình luận động viên | ❌ | ✅ | ✅ | ✅ |
| Báo cáo dấu hiệu bất thường | ❌ | ✅ | ✅ | ✅ |
| Nộp hồ sơ KYC dùng chung | ❌ | ✅ (Bắt buộc trước khi tạo hồ sơ) | ✅ (Bắt buộc khi tổng đóng góp > 10tr) | ❌ |
| Tạo hồ sơ kêu gọi & tải chứng từ | ❌ | ✅ **Chỉ khi `kyc_status == APPROVED`** | ❌ | ❌ |
| Tải biên lai tất toán sau khi nhận tiền | ❌ | ✅ (Chỉ hồ sơ của mình) | ❌ | ❌ |
| Đóng góp hỗ trợ trả nợ | ❌ | ❌ *(hoặc chuyển vai trò Donor nếu hỗ trợ)* | ✅ (≤ 10tr không cần KYC; > 10tr phải `APPROVED`) | ❌ |
| Xem ảnh KYC qua Signed URL 10 phút & Duyệt/Từ chối KYC | ❌ | ❌ | ❌ | ✅ |
| Thẩm định hồ sơ, xử lý cờ rủi ro, xác nhận biên lai tất toán | ❌ | ❌ | ❌ | ✅ |
| Xem Dashboard tổng quan & tra cứu `audit_logs` | ❌ | ❌ | ❌ | ✅ |

---

## 4. Sơ đồ Luồng Nghiệp vụ KYC 2 Chiều Dùng chung

### 4.1. Luồng tổng thể 2 chiều (`RECIPIENT` & `DONOR`)

```mermaid
flowchart TD
    Start(["Người dùng đăng ký tài khoản (F01)"]) --> Init["Khởi tạo users: kyc_status = UNVERIFIED, unverified_donated_total = 0"]
    Init --> RoleCheck{"Vai trò người dùng?"}

    %% Chiều 1: RECIPIENT
    RoleCheck -->|RECIPIENT| RecAction["Bấm 'Tạo hồ sơ kêu gọi'"]
    RecAction --> RecKyc{"kyc_status == APPROVED?"}
    RecKyc -->|Không| RecBlock["FE khóa nút + BE chặn POST /api/requests (403 KYC_REQUIRED)"]
    RecBlock --> SharedKyc
    RecKyc -->|Có| CreateReq["Mở form tạo hồ sơ + Upload chứng từ (public-evidence)"]
    CreateReq --> AutoRisk["Bộ lọc rủi ro tự động (Anti-Fraud / AML)"]
    AutoRisk --> AdminReqReview["Hàng đợi Admin thẩm định hồ sơ (F04)"]

    %% Chiều 2: DONOR
    RoleCheck -->|DONOR| DonorAction["Chọn hồ sơ & nhập số tiền đóng góp (amount)"]
    DonorAction --> DonorKyc{"kyc_status == APPROVED?"}
    DonorKyc -->|Có| CreatePay["Sinh phiên VietQR Sandbox & mã nội dung duy nhất"]
    DonorKyc -->|Không| LimitCheck{"unverified_donated_total + amount <= 10.000.000đ?"}
    LimitCheck -->|Có| CreatePay
    LimitCheck -->|Không| LimitErr["BE trả lỗi 403 KYC_LIMIT_EXCEEDED + FE lưu returnUrl"]
    LimitErr --> SharedKyc

    %% Luồng KYC dùng chung
    SharedKyc["Màn hình Nộp KYC Dùng chung (F02): Họ tên, CCCD, STK, 3 ảnh + Mã ngày"]
    SharedKyc --> HashCheck{"SHA-256(CCCD) đã tồn tại ở tài khoản khác?"}
    HashCheck -->|Có| DupErr["Từ chối ngay: 409 DUPLICATE_CCCD"]
    HashCheck -->|Không| SavePrivate["Lưu 3 ảnh vào MinIO bucket private-kyc -> kyc_status = PENDING"]
    SavePrivate --> AdminKyc["Admin xem ảnh qua Signed URL (10 phút) & đối chiếu CCCD <-> Chủ TK"]
    AdminKyc --> AdminDecision{"Quyết định của Admin?"}
    AdminDecision -->|Duyệt| KycApproved["kyc_status = APPROVED + Ghi audit_logs"]
    AdminDecision -->|Từ chối + Lý do| KycRejected["kyc_status = REJECTED + Ghi audit_logs -> Cho phép nộp lại"]
    KycApproved --> ReturnFlow["Mở khóa tạo hồ sơ (RECIPIENT) hoặc quay lại returnUrl đóng góp (DONOR)"]
```

### 4.2. Máy Trạng thái Dữ liệu (State Machine)

```mermaid
stateDiagram-v2
    state "Hồ sơ KYC (users.kyc_status)" as KYC {
        [*] --> UNVERIFIED
        UNVERIFIED --> PENDING : Nộp hồ sơ KYC
        PENDING --> APPROVED : Admin xác nhận khớp CCCD & Chủ TK
        PENDING --> REJECTED : Admin từ chối (kèm lý do)
        REJECTED --> PENDING : Người dùng nộp lại
    }

    state "Hồ sơ kêu gọi (support_requests.status)" as REQ {
        [*] --> PENDING_REVIEW : Tạo hồ sơ (yêu cầu kyc_status == APPROVED)
        PENDING_REVIEW --> NEED_MORE_INFO : Admin yêu cầu bổ sung chứng từ
        NEED_MORE_INFO --> PENDING_REVIEW : Người nhận bổ sung chứng từ
        PENDING_REVIEW --> APPROVED_PUBLIC : Admin duyệt công khai
        PENDING_REVIEW --> REJECTED_REQ : Admin từ chối
        APPROVED_PUBLIC --> COMPLETED : current_amount == target_amount
        APPROVED_PUBLIC --> FLAGGED_HIDDEN : >= 5 báo cáo vi phạm hoặc Admin ẩn
        FLAGGED_HIDDEN --> APPROVED_PUBLIC : Admin rà soát hợp lệ & mở lại
    }

    state "Giao dịch đóng góp (donations.status)" as DON {
        [*] --> INITIATED : Sinh VietQR Sandbox
        INITIATED --> SUCCESS : Webhook xác nhận -> cộng current_amount
        INITIATED --> EXPIRED_OR_FAILED : Hết hạn / Thất bại
    }
```
