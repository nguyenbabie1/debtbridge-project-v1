# T02 — Sơ đồ ERD Chuẩn hóa & Đặc tả CSDL PostgreSQL (DebtBridge)

- **Hệ quản trị CSDL:** PostgreSQL 16 (`TIMESTAMPTZ`, `BIGINT` VNĐ cho tiền tệ, không dùng `FLOAT/REAL`)
- **Công cụ Migration:** Flyway (`backend/src/main/resources/db/migration/V1__init_debtbridge_schema.sql`)
- **Rollback Script:** [V1__init_debtbridge_schema_rollback.sql](file:///c:/Users/HCLaptop.com/Downloads/dự%20án%20cá%20nhân/debtbridge/docs/rollback/V1__init_debtbridge_schema_rollback.sql)

---

## 1. Sơ đồ Quan hệ Thực thể (Mermaid ERD)

```mermaid
erDiagram
    users ||--o{ kyc_verifications : "nộp hồ sơ KYC"
    users ||--o{ kyc_verifications : "admin duyệt"
    users ||--o{ cases : "tạo hồ sơ kêu gọi"
    cases ||--o{ case_documents : "đính kèm chứng từ"
    cases ||--o{ case_reviews : "lịch sử thẩm định"
    users ||--o{ case_reviews : "admin thẩm định"
    cases ||--o{ donations : "nhận đóng góp"
    users ||--o{ donations : "mạnh thường quân"
    cases ||--o{ comments : "bình luận động viên"
    users ||--o{ comments : "tác giả bình luận"
    cases ||--o{ violation_reports : "bị báo cáo vi phạm"
    users ||--o{ violation_reports : "người báo cáo"
    users ||--o{ audit_logs : "người thực hiện"

    users {
        bigserial id PK
        text email UK
        text phone UK
        text password_hash
        text full_name
        text role "RECIPIENT | DONOR | ADMIN"
        text kyc_status "UNVERIFIED | PENDING | APPROVED | REJECTED"
        bigint unverified_donated_total "VNĐ, default 0"
        boolean is_active
        timestamptz created_at
        timestamptz updated_at
    }

    kyc_verifications {
        bigserial id PK
        bigint user_id FK
        text full_name_on_id
        char64 cccd_hash UK "SHA-256 chống trùng CCCD"
        char4 cccd_last4
        text bank_name
        text bank_account_number
        text bank_account_holder
        text daily_verification_code
        text id_front_object_key "MinIO private-kyc"
        text id_back_object_key "MinIO private-kyc"
        text selfie_object_key "MinIO private-kyc"
        text status "PENDING | APPROVED | REJECTED"
        text rejection_reason
        bigint reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
        timestamptz updated_at
    }

    cases {
        bigserial id PK
        bigint recipient_id FK
        text case_type "DEBT_REPAYMENT | HARDSHIP"
        text category "BANK_LOAN | MEDICAL_DEBT | TUITION_DEBT | HARDSHIP_SUPPORT"
        text title
        text story
        text province_district
        bigint target_amount "VNĐ > 0"
        bigint current_amount "VNĐ >= 0"
        timestamptz deadline_at
        text status "PENDING_REVIEW | NEED_MORE_INFO | APPROVED_PUBLIC | REJECTED | COMPLETED | FLAGGED_HIDDEN"
        int risk_score
        jsonb risk_flags
        boolean is_settled_verified
        text settlement_receipt_key
        timestamptz created_at
        timestamptz updated_at
    }

    case_documents {
        bigserial id PK
        bigint case_id FK
        text doc_type "DEBT_CONTRACT | HOSPITAL_BILL | TUITION_NOTICE | SETTLEMENT_RECEIPT | OTHER"
        text file_name
        text content_type
        bigint file_size_bytes
        text object_key "MinIO public-evidence"
        boolean is_public
        timestamptz created_at
    }

    case_reviews {
        bigserial id PK
        bigint case_id FK
        bigint admin_id FK
        text decision "APPROVED_PUBLIC | NEED_MORE_INFO | REJECTED | FLAGGED_HIDDEN"
        jsonb checklist_result
        text note
        timestamptz created_at
    }

    donations {
        bigserial id PK
        bigint case_id FK
        bigint donor_id FK
        bigint amount "VNĐ > 0"
        text transfer_code UK "Mã nội dung VietQR duy nhất"
        text message
        boolean is_anonymous
        text status "INITIATED | SUCCESS | EXPIRED | FAILED"
        text payment_provider "VIETQR_SANDBOX"
        text provider_tx_id
        timestamptz paid_at
        timestamptz created_at
        timestamptz updated_at
    }

    comments {
        bigserial id PK
        bigint case_id FK
        bigint user_id FK
        text content
        boolean is_hidden
        timestamptz created_at
        timestamptz updated_at
    }

    violation_reports {
        bigserial id PK
        bigint case_id FK
        bigint reporter_id FK
        text reason "FAKE_DOCUMENT | PAID_OFFLINE | FALSE_INFO | OTHER"
        text description
        text status "OPEN | REVIEWED_VALID | REVIEWED_DISMISSED"
        bigint reviewed_by FK
        timestamptz reviewed_at
        timestamptz created_at
    }

    audit_logs {
        bigserial id PK
        bigint actor_id FK
        text actor_role
        text action
        text target_type
        bigint target_id
        jsonb metadata
        text ip_address
        timestamptz created_at
    }
```

---

## 2. Ràng buộc Toàn vẹn & Chính sách `ON DELETE`

| Bảng | Khóa ngoại | Hành vi `ON DELETE` | Lý do nghiệp vụ |
|---|---|---|---|
| `kyc_verifications` | `user_id → users(id)` | `RESTRICT` | Không được xóa tài khoản đang có hồ sơ định danh KYC. |
| `kyc_verifications` | `reviewed_by → users(id)` | `RESTRICT` | Giữ nguyên dấu vết kiểm duyệt viên. |
| `cases` | `recipient_id → users(id)` | `RESTRICT` | Dữ liệu kêu gọi tài chính phải bảo toàn lịch sử. |
| `case_documents` | `case_id → cases(id)` | `CASCADE` | Chứng từ phụ thuộc hoàn toàn vào vòng đời hồ sơ. |
| `case_reviews` | `case_id → cases(id)` | `RESTRICT` | Bảo toàn lịch sử thẩm định của Admin. |
| `donations` | `case_id → cases(id)`, `donor_id → users(id)` | `RESTRICT` | Dữ liệu giao dịch tài chính tuyệt đối không xóa dây chuyền. |
| `comments` | `case_id → cases(id)`, `user_id → users(id)` | `CASCADE` / `RESTRICT` | Xóa bình luận theo hồ sơ nếu hủy nháp, giữ tác giả. |
| `violation_reports` | `(case_id, reporter_id)` UNIQUE | `RESTRICT` | Mỗi tài khoản chỉ báo cáo 1 lần/hồ sơ để đếm chính xác ngưỡng ≥ 5 tài khoản khác nhau. |
| `audit_logs` | `actor_id → users(id)` | `SET NULL` | Nhật ký bất biến không bao giờ mất ngay cả khi tài khoản bị vô hiệu hóa. |

---

## 3. Chiến lược Đánh Index

- **Chống gian lận & Duy nhất:**
  - `uq_kyc_cccd_hash_active` trên `kyc_verifications(cccd_hash) WHERE status IN ('PENDING', 'APPROVED')` — đảm bảo 1 số CCCD không thể dùng cho 2 tài khoản đang chờ duyệt hoặc đã duyệt, trong khi vẫn cho phép người bị từ chối nộp lại.
  - `uq_donations_transfer_code` trên `donations(transfer_code)` — chống trùng mã chuyển khoản VietQR.
  - `uq_violation_reports_case_reporter` trên `violation_reports(case_id, reporter_id)` — chống spam báo cáo từ cùng 1 tài khoản.
- **Lọc & Tìm kiếm nhanh:**
  - `idx_users_kyc_status`, `idx_users_role`
  - `idx_cases_public_discovery` trên `cases(status, category, deadline_at)`
  - `idx_donations_case_status_paid` trên `donations(case_id, status, paid_at DESC)` (tối ưu bảng sao kê công khai)
  - Index trên toàn bộ cột khóa ngoại (`user_id`, `recipient_id`, `case_id`, `donor_id`, `admin_id`, `actor_id`).
