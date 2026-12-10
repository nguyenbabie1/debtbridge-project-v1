-- ============================================================================
-- DebtBridge v1.0 - Initial PostgreSQL Schema Migration (Task T02)
-- Tables: users, kyc_verifications, cases, case_documents, case_reviews,
--         donations, comments, violation_reports, audit_logs
-- ============================================================================

-- 1. USERS
CREATE TABLE users (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    email                     TEXT NOT NULL UNIQUE,
    phone                     TEXT NOT NULL UNIQUE,
    password_hash             TEXT NOT NULL,
    full_name                 TEXT NOT NULL,
    role                      TEXT NOT NULL DEFAULT 'DONOR'
                              CHECK (role IN ('RECIPIENT', 'DONOR', 'ADMIN')),
    kyc_status                TEXT NOT NULL DEFAULT 'UNVERIFIED'
                              CHECK (kyc_status IN ('UNVERIFIED', 'PENDING', 'APPROVED', 'REJECTED')),
    unverified_donated_total  BIGINT NOT NULL DEFAULT 0
                              CHECK (unverified_donated_total >= 0),
    is_active                 BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_users_role ON users (role);
CREATE INDEX idx_users_kyc_status ON users (kyc_status);

-- 2. KYC_VERIFICATIONS (Shared 2-way KYC for RECIPIENT & DONOR)
CREATE TABLE kyc_verifications (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id                   BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    full_name_on_id           TEXT NOT NULL,
    cccd_hash                 CHAR(64) NOT NULL,
    cccd_last4                CHAR(4) NOT NULL,
    bank_name                 TEXT NOT NULL,
    bank_account_number       TEXT NOT NULL,
    bank_account_holder       TEXT NOT NULL,
    daily_verification_code   TEXT NOT NULL,
    id_front_object_key       TEXT NOT NULL,
    id_back_object_key        TEXT NOT NULL,
    selfie_object_key         TEXT NOT NULL,
    status                    TEXT NOT NULL DEFAULT 'PENDING'
                              CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),
    rejection_reason          TEXT,
    reviewed_by               BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_at               TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_kyc_user_id ON kyc_verifications (user_id);
CREATE INDEX idx_kyc_status_created ON kyc_verifications (status, created_at DESC);
CREATE INDEX idx_kyc_reviewed_by ON kyc_verifications (reviewed_by);
-- Prevent duplicate CCCD across active (PENDING or APPROVED) KYC submissions
CREATE UNIQUE INDEX uq_kyc_cccd_hash_active
    ON kyc_verifications (cccd_hash)
    WHERE status IN ('PENDING', 'APPROVED');

-- 3. CASES (Support / Debt Repayment Requests)
CREATE TABLE cases (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    recipient_id              BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    case_type                 TEXT NOT NULL
                              CHECK (case_type IN ('DEBT_REPAYMENT', 'HARDSHIP')),
    category                  TEXT NOT NULL
                              CHECK (category IN ('BANK_LOAN', 'MEDICAL_DEBT', 'TUITION_DEBT', 'HARDSHIP_SUPPORT')),
    title                     TEXT NOT NULL,
    story                     TEXT NOT NULL,
    province_district         TEXT NOT NULL,
    target_amount             BIGINT NOT NULL CHECK (target_amount > 0),
    current_amount            BIGINT NOT NULL DEFAULT 0 CHECK (current_amount >= 0),
    deadline_at               TIMESTAMPTZ NOT NULL,
    status                    TEXT NOT NULL DEFAULT 'PENDING_REVIEW'
                              CHECK (status IN (
                                  'PENDING_REVIEW',
                                  'NEED_MORE_INFO',
                                  'APPROVED_PUBLIC',
                                  'REJECTED',
                                  'COMPLETED',
                                  'FLAGGED_HIDDEN'
                              )),
    risk_score                INTEGER NOT NULL DEFAULT 0 CHECK (risk_score >= 0),
    risk_flags                JSONB NOT NULL DEFAULT '[]'::jsonb,
    is_settled_verified       BOOLEAN NOT NULL DEFAULT FALSE,
    settlement_receipt_key    TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT chk_cases_current_lte_target CHECK (current_amount <= target_amount)
);

CREATE INDEX idx_cases_recipient_id ON cases (recipient_id);
CREATE INDEX idx_cases_status ON cases (status);
CREATE INDEX idx_cases_public_discovery ON cases (status, category, deadline_at ASC);
CREATE INDEX idx_cases_risk_score ON cases (risk_score DESC) WHERE status IN ('PENDING_REVIEW', 'FLAGGED_HIDDEN');

-- 4. CASE_DOCUMENTS (Evidence & Settlement Receipts)
CREATE TABLE case_documents (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    doc_type                  TEXT NOT NULL
                              CHECK (doc_type IN (
                                  'DEBT_CONTRACT',
                                  'HOSPITAL_BILL',
                                  'TUITION_NOTICE',
                                  'SETTLEMENT_RECEIPT',
                                  'OTHER'
                              )),
    file_name                 TEXT NOT NULL,
    content_type              TEXT NOT NULL,
    file_size_bytes           BIGINT NOT NULL CHECK (file_size_bytes > 0),
    object_key                TEXT NOT NULL,
    is_public                 BOOLEAN NOT NULL DEFAULT TRUE,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_case_documents_case_id ON case_documents (case_id);

-- 5. CASE_REVIEWS (Admin Review History & Checklists)
CREATE TABLE case_reviews (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
    admin_id                  BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    decision                  TEXT NOT NULL
                              CHECK (decision IN ('APPROVED_PUBLIC', 'NEED_MORE_INFO', 'REJECTED', 'FLAGGED_HIDDEN')),
    checklist_result          JSONB NOT NULL DEFAULT '{}'::jsonb,
    note                      TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_case_reviews_case_id ON case_reviews (case_id, created_at DESC);
CREATE INDEX idx_case_reviews_admin_id ON case_reviews (admin_id);

-- 6. DONATIONS (VietQR Sandbox & Public Transparency Statement)
CREATE TABLE donations (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
    donor_id                  BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    amount                    BIGINT NOT NULL CHECK (amount > 0),
    transfer_code             TEXT NOT NULL UNIQUE,
    message                   TEXT,
    is_anonymous              BOOLEAN NOT NULL DEFAULT FALSE,
    status                    TEXT NOT NULL DEFAULT 'INITIATED'
                              CHECK (status IN ('INITIATED', 'SUCCESS', 'EXPIRED', 'FAILED')),
    payment_provider          TEXT NOT NULL DEFAULT 'VIETQR_SANDBOX',
    provider_tx_id            TEXT,
    paid_at                   TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_donations_case_id ON donations (case_id);
CREATE INDEX idx_donations_donor_id ON donations (donor_id);
CREATE INDEX idx_donations_case_public_statement
    ON donations (case_id, paid_at DESC)
    WHERE status = 'SUCCESS';

-- 7. COMMENTS (Encouragement Messages on Public Cases)
CREATE TABLE comments (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE CASCADE,
    user_id                   BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    content                   TEXT NOT NULL CHECK (length(trim(content)) > 0),
    is_hidden                 BOOLEAN NOT NULL DEFAULT FALSE,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_comments_case_id ON comments (case_id, created_at DESC);
CREATE INDEX idx_comments_user_id ON comments (user_id);

-- 8. VIOLATION_REPORTS (Community Fraud/Anomaly Reporting)
CREATE TABLE violation_reports (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
    reporter_id               BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    reason                    TEXT NOT NULL
                              CHECK (reason IN ('FAKE_DOCUMENT', 'PAID_OFFLINE', 'FALSE_INFO', 'OTHER')),
    description               TEXT,
    status                    TEXT NOT NULL DEFAULT 'OPEN'
                              CHECK (status IN ('OPEN', 'REVIEWED_VALID', 'REVIEWED_DISMISSED')),
    reviewed_by               BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    reviewed_at               TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    CONSTRAINT uq_violation_reports_case_reporter UNIQUE (case_id, reporter_id)
);

CREATE INDEX idx_violation_reports_case_status ON violation_reports (case_id, status);
CREATE INDEX idx_violation_reports_reporter_id ON violation_reports (reporter_id);

-- 9. AUDIT_LOGS (Immutable Admin & System Audit Trail)
CREATE TABLE audit_logs (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    actor_id                  BIGINT REFERENCES users(id) ON DELETE SET NULL,
    actor_role                TEXT NOT NULL,
    action                    TEXT NOT NULL,
    target_type               TEXT NOT NULL,
    target_id                 BIGINT NOT NULL,
    metadata                  JSONB NOT NULL DEFAULT '{}'::jsonb,
    ip_address                TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_audit_logs_actor_id ON audit_logs (actor_id);
CREATE INDEX idx_audit_logs_target ON audit_logs (target_type, target_id);
CREATE INDEX idx_audit_logs_created_at ON audit_logs (created_at DESC);
