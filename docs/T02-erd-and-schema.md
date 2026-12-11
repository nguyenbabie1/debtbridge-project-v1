# T02 — Sơ đồ ERD Chuẩn hóa & Đặc tả CSDL PostgreSQL v2.0 (4 Trụ cột)

- **Hệ quản trị CSDL:** PostgreSQL 16 (`TIMESTAMPTZ`, `BIGINT` VNĐ cho tiền tệ)
- **Migrations:**
  - `V1__init_debtbridge_schema.sql` (khởi tạo nền tảng)
  - `V2__align_v2_four_pillars.sql` (nâng cấp 4 vai trò `CHARITY_ORG`, KYC tổ chức, trạng thái v2.0, bảng `support_requests` & `support_proofs`, bỏ bảng trung gian `donations`)
- **Rollback Script V2:** [V2__align_v2_four_pillars_rollback.sql](file:///c:/Users/HCLaptop.com/Downloads/dự%20án%20cá%20nhân/debtbridge/docs/rollback/V2__align_v2_four_pillars_rollback.sql)

---

## Sơ đồ Quan hệ Thực thể v2.0 (10 Bảng: 9 Bảng Nghiệp vụ + `audit_logs`)

```mermaid
erDiagram
    users ||--o{ kyc_verifications : "nộp KYC cá nhân/tổ chức"
    users ||--o{ cases : "đăng hồ sơ / bảo lãnh"
    cases ||--o{ case_documents : "chứng từ gốc"
    cases ||--o{ case_reviews : "lịch sử thẩm định"
    cases ||--o{ support_requests : "yêu cầu liên hệ hỗ trợ"
    users ||--o{ support_requests : "người giúp đỡ gửi liên hệ"
    support_requests ||--o{ support_proofs : "biên bản ký tay / biên lai"
    cases ||--o{ comments : "bình luận động viên"
    cases ||--o{ violation_reports : "báo cáo vi phạm"
    users ||--o{ audit_logs : "nhật ký kiểm duyệt bất biến"

    users {
        bigserial id PK
        text email UK
        text phone UK
        text password_hash
        text full_name
        text role "RECIPIENT | CHARITY_ORG | DONOR | ADMIN"
        text kyc_status "UNVERIFIED | PENDING | APPROVED | REJECTED"
        boolean is_active
    }

    kyc_verifications {
        bigserial id PK
        bigint user_id FK
        text kyc_type "INDIVIDUAL | ORGANIZATION"
        text org_name "Tổ chức thiện nguyện"
        text org_license_number "Số giấy phép"
        text org_document_object_key "MinIO private-kyc"
        text full_name_on_id
        char64 cccd_hash UK "HMAC-SHA256 chống trùng"
        char4 cccd_last4
        text status "PENDING | APPROVED | REJECTED"
    }

    cases {
        bigserial id PK
        bigint recipient_id FK
        text case_type "DEBT_REPAYMENT | HARDSHIP | CHARITY_GUARANTEED"
        text category
        text title
        bigint target_amount
        bigint current_amount
        text status "PENDING_REVIEW | NEED_INFO | APPROVED | REJECTED | COMPLETED | SUSPENDED"
    }

    support_requests {
        bigserial id PK
        bigint case_id FK
        bigint supporter_id FK
        bigint pledged_amount
        text support_scope "PARTIAL | FULL"
        text support_mode "DIRECT_MEETING | DIRECT_TO_INSTITUTION"
        text status "PENDING_CONFIRM | REJECTED | CONNECTED | PROOF_SUBMITTED | VERIFIED | CANCELLED"
        bigint confirmed_by FK
    }

    support_proofs {
        bigserial id PK
        bigint support_request_id FK
        bigint uploaded_by FK
        text proof_type "HANDOVER_MINUTES | BANK_RECEIPT | INSTITUTION_RECEIPT"
        bigint actual_amount
        text object_key
        text status "PENDING_VERIFY | VERIFIED | REJECTED"
        bigint verified_by FK
    }
```
