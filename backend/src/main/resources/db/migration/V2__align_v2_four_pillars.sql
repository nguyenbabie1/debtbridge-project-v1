-- ============================================================================
-- DebtBridge v2.0 - Four Pillars Alignment Migration (No Intermediate Funds)
-- Pillars: 1. Xác minh (KYC Cá nhân & Tổ chức)
--          2. Xác nhận hồ sơ (cases)
--          3. Liên hệ hỗ trợ & xác nhận kết nối (support_requests)
--          4. Minh bạch biên bản / biên lai (support_proofs)
-- ============================================================================

-- 1. USERS: Add 4th role CHARITY_ORG
ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('RECIPIENT', 'CHARITY_ORG', 'DONOR', 'ADMIN'));

-- 2. KYC_VERIFICATIONS: Support INDIVIDUAL & ORGANIZATION KYC, make bank_* optional
ALTER TABLE kyc_verifications
    ADD COLUMN IF NOT EXISTS kyc_type TEXT NOT NULL DEFAULT 'INDIVIDUAL'
        CHECK (kyc_type IN ('INDIVIDUAL', 'ORGANIZATION')),
    ADD COLUMN IF NOT EXISTS org_name TEXT,
    ADD COLUMN IF NOT EXISTS org_license_number TEXT,
    ADD COLUMN IF NOT EXISTS org_document_object_key TEXT;

ALTER TABLE kyc_verifications
    ALTER COLUMN bank_name DROP NOT NULL,
    ALTER COLUMN bank_account_number DROP NOT NULL,
    ALTER COLUMN bank_account_holder DROP NOT NULL;

CREATE INDEX IF NOT EXISTS idx_kyc_type ON kyc_verifications (kyc_type);

-- 3. CASES: Add CHARITY_GUARANTEED & align case_status to v2.0 state machine
UPDATE cases SET status = 'NEED_INFO' WHERE status = 'NEED_MORE_INFO';
UPDATE cases SET status = 'APPROVED' WHERE status = 'APPROVED_PUBLIC';
UPDATE cases SET status = 'SUSPENDED' WHERE status = 'FLAGGED_HIDDEN';

ALTER TABLE cases DROP CONSTRAINT IF EXISTS cases_case_type_check;
ALTER TABLE cases
    ADD CONSTRAINT cases_case_type_check
    CHECK (case_type IN ('DEBT_REPAYMENT', 'HARDSHIP', 'CHARITY_GUARANTEED'));

ALTER TABLE cases DROP CONSTRAINT IF EXISTS cases_status_check;
ALTER TABLE cases
    ADD CONSTRAINT cases_status_check
    CHECK (status IN (
        'PENDING_REVIEW',
        'NEED_INFO',
        'APPROVED',
        'REJECTED',
        'COMPLETED',
        'SUSPENDED'
    ));

-- Update partial risk index to match SUSPENDED
DROP INDEX IF EXISTS idx_cases_risk_score;
CREATE INDEX idx_cases_risk_score
    ON cases (risk_score DESC)
    WHERE status IN ('PENDING_REVIEW', 'SUSPENDED');

-- 4. CASE_REVIEWS: Align decision enum with v2.0
UPDATE case_reviews SET decision = 'APPROVED' WHERE decision = 'APPROVED_PUBLIC';
UPDATE case_reviews SET decision = 'NEED_INFO' WHERE decision = 'NEED_MORE_INFO';
UPDATE case_reviews SET decision = 'SUSPENDED' WHERE decision = 'FLAGGED_HIDDEN';

ALTER TABLE case_reviews DROP CONSTRAINT IF EXISTS case_reviews_decision_check;
ALTER TABLE case_reviews
    ADD CONSTRAINT case_reviews_decision_check
    CHECK (decision IN ('APPROVED', 'NEED_INFO', 'REJECTED', 'SUSPENDED'));

-- 5. SUPPORT_REQUESTS (Pillar 3: Contact & Admin Connection Confirmation)
CREATE TABLE support_requests (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    case_id                   BIGINT NOT NULL REFERENCES cases(id) ON DELETE RESTRICT,
    supporter_id              BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    pledged_amount            BIGINT NOT NULL CHECK (pledged_amount > 0),
    support_scope             TEXT NOT NULL DEFAULT 'PARTIAL'
                              CHECK (support_scope IN ('PARTIAL', 'FULL')),
    support_mode              TEXT NOT NULL
                              CHECK (support_mode IN ('DIRECT_MEETING', 'DIRECT_TO_INSTITUTION')),
    contact_phone             TEXT NOT NULL,
    contact_email             TEXT NOT NULL,
    message                   TEXT,
    is_anonymous              BOOLEAN NOT NULL DEFAULT FALSE,
    meeting_schedule          TEXT,
    status                    TEXT NOT NULL DEFAULT 'PENDING_CONFIRM'
                              CHECK (status IN (
                                  'PENDING_CONFIRM',
                                  'REJECTED',
                                  'CONNECTED',
                                  'PROOF_SUBMITTED',
                                  'VERIFIED',
                                  'CANCELLED'
                              )),
    rejection_reason          TEXT,
    confirmed_by              BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    confirmed_at              TIMESTAMPTZ,
    expires_at                TIMESTAMPTZ,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_requests_case_id ON support_requests (case_id);
CREATE INDEX idx_support_requests_supporter_id ON support_requests (supporter_id);
CREATE INDEX idx_support_requests_status_created ON support_requests (status, created_at ASC);
CREATE INDEX idx_support_requests_confirmed_by ON support_requests (confirmed_by);

-- 6. SUPPORT_PROOFS (Pillar 4: Handover Minutes / Direct Institution Receipts)
CREATE TABLE support_proofs (
    id                        BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    support_request_id        BIGINT NOT NULL REFERENCES support_requests(id) ON DELETE RESTRICT,
    uploaded_by               BIGINT NOT NULL REFERENCES users(id) ON DELETE RESTRICT,
    proof_type                TEXT NOT NULL
                              CHECK (proof_type IN (
                                  'HANDOVER_MINUTES',
                                  'BANK_RECEIPT',
                                  'INSTITUTION_RECEIPT'
                              )),
    actual_amount             BIGINT NOT NULL CHECK (actual_amount > 0),
    file_name                 TEXT NOT NULL,
    content_type              TEXT NOT NULL,
    file_size_bytes           BIGINT NOT NULL CHECK (file_size_bytes > 0),
    object_key                TEXT NOT NULL,
    status                    TEXT NOT NULL DEFAULT 'PENDING_VERIFY'
                              CHECK (status IN ('PENDING_VERIFY', 'VERIFIED', 'REJECTED')),
    verified_by               BIGINT REFERENCES users(id) ON DELETE RESTRICT,
    verified_at               TIMESTAMPTZ,
    note                      TEXT,
    created_at                TIMESTAMPTZ NOT NULL DEFAULT now(),
    updated_at                TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX idx_support_proofs_request_id ON support_proofs (support_request_id);
CREATE INDEX idx_support_proofs_uploaded_by ON support_proofs (uploaded_by);
CREATE INDEX idx_support_proofs_status ON support_proofs (status, created_at ASC);

-- 7. Remove unused v1.0 intermediate payment table (replaced by support_requests + support_proofs)
DROP TABLE IF EXISTS donations;
