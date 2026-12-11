export type UserRole = 'RECIPIENT' | 'CHARITY_ORG' | 'DONOR' | 'ADMIN'

export type KycStatus = 'UNVERIFIED' | 'PENDING' | 'APPROVED' | 'REJECTED'

export interface UserProfile {
  id: number
  email: string
  phone: string
  fullName: string
  role: UserRole
  kycStatus: KycStatus
  unverifiedDonatedTotal: number
  kycRejectionReason?: string | null
}

export interface AuthResponse {
  accessToken: string
  refreshToken: string
  tokenType: string
  expiresInMs: number
  user: UserProfile
}

export interface RegisterPayload {
  email: string
  phone: string
  password: string
  fullName: string
  role: 'DONOR' | 'RECIPIENT' | 'CHARITY_ORG'
}

export interface LoginPayload {
  email: string
  password: string
}

export interface ApiErrorResponse {
  timestamp?: string
  status: number
  errorCode: string
  message: string
  fieldErrors?: Record<string, string>
}
