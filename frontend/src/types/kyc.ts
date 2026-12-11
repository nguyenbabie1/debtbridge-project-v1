import type { KycStatus, UserRole } from './auth'

export type KycVerificationStatus = 'PENDING' | 'APPROVED' | 'REJECTED'
export type KycType = 'INDIVIDUAL' | 'ORGANIZATION'

export interface KycSubmissionSummary {
  id: number
  kycType: KycType
  orgName: string | null
  orgLicenseNumber: string | null
  fullNameOnId: string
  cccdMasked: string
  bankName: string | null
  bankAccountNumber: string | null
  bankAccountHolder: string | null
  dailyVerificationCode: string
  status: KycVerificationStatus
  rejectionReason: string | null
  submittedAt: string
  reviewedAt: string | null
}

export interface MyKycResponse {
  kycStatus: KycStatus
  expectedKycType: KycType
  dailyVerificationCode: string
  latestSubmission: KycSubmissionSummary | null
}

export interface AdminKycItem {
  id: number
  userId: number
  userEmail: string
  userPhone: string
  userRole: UserRole
  kycType: KycType
  orgName: string | null
  orgLicenseNumber: string | null
  fullNameOnId: string
  cccdMasked: string
  bankName: string | null
  bankAccountNumber: string | null
  bankAccountHolder: string | null
  status: KycVerificationStatus
  rejectionReason: string | null
  submittedAt: string
  reviewedAt: string | null
}

export interface AdminKycDetail {
  id: number
  userId: number
  userEmail: string
  userPhone: string
  userRole: UserRole
  kycType: KycType
  orgName: string | null
  orgLicenseNumber: string | null
  fullNameOnId: string
  cccdMasked: string
  bankName: string | null
  bankAccountNumber: string | null
  bankAccountHolder: string | null
  dailyVerificationCode: string
  bankHolderMatchesIdName: boolean | null
  idFrontSignedUrl: string
  idBackSignedUrl: string
  selfieSignedUrl: string
  orgDocumentSignedUrl: string | null
  signedUrlExpiresInSeconds: number
  status: KycVerificationStatus
  rejectionReason: string | null
  reviewedBy: number | null
  submittedAt: string
  reviewedAt: string | null
}
