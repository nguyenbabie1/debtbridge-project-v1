# T01 — Tài liệu Chốt Phạm vi v2.0 (Mô hình 4 Trụ cột — Không Cầm tiền) & Phân quyền 4 Vai trò

- **Dự án:** DebtBridge – Nền tảng Kết nối & Xác minh Hỗ trợ Trả nợ và Hoàn cảnh Khó khăn
- **Phiên bản:** v2.0 (Khớp `SRS_va_Phan_ra_Cong_viec_DebtBridge-v2.docx`, `Ke_hoach_du_an_DebtBridge-v5.xlsx`, `Phan_chia_cong_viec_theo_ngay_DebtBridge-v3.xlsx`)
- **Nguyên tắc vận hành 4 trụ cột:** **1. Xác minh (KYC) → 2. Xác nhận hồ sơ → 3. Liên hệ hỗ trợ & Admin xác nhận kết nối → 4. Minh bạch biên bản/biên lai** *(Bỏ hạn mức 10 triệu, không nạp tiền trung gian)*.

---

## 1. Phạm vi Tính năng MVP v1.0 (F01 – F08) vs Backlog v2.0 (F09)

| Mã | Tính năng | Module | Mục tiêu chính |
|---|---|---|---|
| **F01** | Đăng ký / Đăng nhập & Phân quyền | Tài khoản | BCrypt, JWT kèm `role` & `kyc_status`, phân quyền **4 vai trò** (`RECIPIENT`, `CHARITY_ORG`, `DONOR`, `ADMIN`). |
| **F02** | Xác minh danh tính & giấy tờ pháp lý (KYC) | Xác minh | KYC cá nhân (`RECIPIENT`: CCCD 2 mặt + ảnh chân dung) & KYC tổ chức (`CHARITY_ORG`: CCCD đại diện + giấy phép/giấy giới thiệu tổ chức); HMAC-SHA256 chống trùng CCCD; Admin duyệt kèm `audit_logs`. |
| **F03** | Đăng hồ sơ mức tiền, lý do nợ & hoàn cảnh | Hồ sơ | Khóa nút & API (`403`) nếu `kyc_status != APPROVED`; tải chứng từ ảnh/PDF; che mờ CCCD/SĐT/địa chỉ công khai. |
| **F04** | Thẩm định & Xác nhận hồ sơ | Xác nhận | Checklist chứng từ, tự gắn cờ gian lận/trùng lặp; Admin ra quyết định `APPROVED`, `NEED_INFO`, `REJECTED`. |
| **F05** | Khám phá, tìm kiếm & lọc hồ sơ đã xác minh | Cộng đồng | Chỉ hiển thị hồ sơ `APPROVED`/`COMPLETED`, huy hiệu "Đã xác minh KYC" / "Tổ chức đã xác minh", lọc loại Trả nợ / Hoàn cảnh / Tổ chức bảo lãnh. |
| **F06** | Yêu cầu liên hệ hỗ trợ & Xác nhận kết nối | Liên hệ | Không hạn mức, không cầm tiền; chọn gặp trực tiếp làm giấy tờ hoặc đóng thẳng bệnh viện/trường học/ngân hàng; Admin xác nhận chống spam (`CONNECTED`) rồi mới mở thông tin liên hệ 2 bên. |
| **F07** | Cập nhật biên bản/biên lai & Lịch sử minh bạch | Minh bạch | Tải ảnh biên bản ký tay / biên lai chuyển thẳng (`PROOF_SUBMITTED`); Admin đối chiếu xác nhận (`VERIFIED`) để cộng tiến độ công khai (hỗ trợ ẩn danh) + bình luận động viên. |
| **F08** | Báo cáo vi phạm & Thống kê minh bạch | Quản trị | Báo cáo vi phạm (tự tạm ẩn `SUSPENDED` khi đủ ngưỡng); dashboard số ca kết nối & tổng giá trị hỗ trợ theo tháng. |
| **F09** | *(Backlog v2.0)* eKYC tự động & chữ ký số biên bản | Mở rộng | Không triển khai trong MVP v1.0. |

---

## 2. Phân quyền 4 Vai trò (RBAC)

| Vai trò | Mã Role | Điều kiện KYC | Quyền hạn cốt lõi |
|---|---|---|---|
| Người cần giúp đỡ | `RECIPIENT` | **Bắt buộc `APPROVED`** | Nộp KYC cá nhân; đăng hồ sơ nợ/hoàn cảnh; bổ sung chứng từ; xác nhận lịch hẹn & tải biên bản đã nhận. |
| Tổ chức thiện nguyện | `CHARITY_ORG` | **Bắt buộc `APPROVED`** | Nộp KYC tổ chức (giấy phép/giấy giới thiệu + CCCD đại diện) để nhận nhãn *"Tổ chức đã xác minh"*; đăng bảo lãnh hồ sơ; gửi yêu cầu liên hệ hỗ trợ. |
| Người giúp đỡ | `DONOR` | **Không bắt buộc** | Khám phá hồ sơ đã duyệt; gửi yêu cầu liên hệ hỗ trợ **không giới hạn số tiền**; tải biên bản/biên lai; bình luận & báo cáo vi phạm. |
| Kiểm duyệt viên | `ADMIN` | Tài khoản nội bộ | Duyệt KYC (cá nhân & tổ chức); thẩm định hồ sơ; xác nhận yêu cầu liên hệ 2 bên; đối chiếu biên bản/biên lai; xử lý báo cáo & xem dashboard/audit logs. |

---

## 3. Ba Máy Trạng thái Dữ liệu (v2.0)

```mermaid
stateDiagram-v2
    state "1. KYC (users.kyc_status)" as KYC {
        [*] --> UNVERIFIED
        UNVERIFIED --> PENDING : Nộp hồ sơ KYC
        PENDING --> APPROVED : Admin duyệt
        PENDING --> REJECTED : Admin từ chối (kèm lý do)
        REJECTED --> PENDING : Nộp lại
    }

    state "2. Hồ sơ (cases.status)" as CASE {
        [*] --> PENDING_REVIEW : Tạo hồ sơ (kyc_status == APPROVED)
        PENDING_REVIEW --> NEED_INFO : Admin yêu cầu bổ sung
        NEED_INFO --> PENDING_REVIEW : Người đăng bổ sung
        PENDING_REVIEW --> APPROVED : Admin xác nhận công khai
        PENDING_REVIEW --> REJECTED : Admin từ chối
        APPROVED --> COMPLETED : Đạt 100% giá trị đã VERIFIED
        APPROVED --> SUSPENDED : Đạt ngưỡng báo cáo vi phạm
    }

    state "3. Yêu cầu liên hệ (support_requests.status)" as REQ {
        [*] --> PENDING_CONFIRM : Người giúp gửi yêu cầu liên hệ
        PENDING_CONFIRM --> REJECTED : Admin từ chối (chống spam)
        PENDING_CONFIRM --> CONNECTED : Admin xác nhận -> mở thông tin 2 bên
        CONNECTED --> PROOF_SUBMITTED : Tải biên bản ký tay / biên lai chuyển thẳng
        CONNECTED --> CANCELLED : Hủy / Quá hạn không phản hồi
        PROOF_SUBMITTED --> VERIFIED : Admin đối chiếu -> cộng tiến độ hồ sơ
    }
```
