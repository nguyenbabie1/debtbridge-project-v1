-- ============================================================================
-- Rollback Script for V2__align_v2_four_pillars.sql
-- ============================================================================

DROP TABLE IF EXISTS support_proofs CASCADE;
DROP TABLE IF EXISTS support_requests CASCADE;

CREATE TABLE IF NOT EXISTS donations (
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

ALTER TABLE kyc_verifications
    DROP COLUMN IF EXISTS org_document_object_key,
    DROP COLUMN IF EXISTS org_license_number,
    DROP COLUMN IF EXISTS org_name,
    DROP COLUMN IF EXISTS kyc_type;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_role_check;
ALTER TABLE users
    ADD CONSTRAINT users_role_check
    CHECK (role IN ('RECIPIENT', 'DONOR', 'ADMIN'));
