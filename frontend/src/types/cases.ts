import type { UserRole } from './auth'

export type CaseType = 'DEBT_REPAYMENT' | 'HARDSHIP' | 'CHARITY_GUARANTEED'
export type CaseCategory = 'BANK_LOAN' | 'MEDICAL_DEBT' | 'TUITION_DEBT' | 'HARDSHIP_SUPPORT'
export type CaseStatus =
  | 'PENDING_REVIEW'
  | 'NEED_INFO'
  | 'APPROVED'
  | 'REJECTED'
  | 'COMPLETED'
  | 'SUSPENDED'
export type DocumentType =
  | 'DEBT_CONTRACT'
  | 'HOSPITAL_BILL'
  | 'TUITION_NOTICE'
  | 'SETTLEMENT_RECEIPT'
  | 'OTHER'

export interface CaseDocumentResponse {
  id: number
  docType: DocumentType
  fileName: string
  contentType: string
  fileSizeBytes: number
  downloadUrl: string
  createdAt: string
}

export interface CaseResponse {
  id: number
  recipientId: number
  recipientName: string
  recipientPhoneMasked: string | null
  recipientRole: UserRole
  caseType: CaseType
  category: CaseCategory
  title: string
  story: string
  provinceDistrict: string
  targetAmount: number
  currentAmount: number
  progressPercent: number
  deadlineAt: string
  status: CaseStatus
  riskScore: number | null
  riskFlags: string[]
  latestReviewNote: string | null
  documents: CaseDocumentResponse[]
  createdAt: string
  updatedAt: string
}

export interface CaseUpsertPayload {
  caseType: CaseType
  category: CaseCategory
  title: string
  story: string
  provinceDistrict: string
  targetAmount: number
  deadlineAt: string
}

export const CASE_TYPE_LABELS: Record<CaseType, string> = {
  DEBT_REPAYMENT: 'Hỗ trợ trả nợ hợp pháp',
  HARDSHIP: 'Hỗ trợ hoàn cảnh khó khăn',
  CHARITY_GUARANTEED: 'Hồ sơ do Tổ chức thiện nguyện bảo lãnh',
}

export const CASE_CATEGORY_LABELS: Record<CaseCategory, string> = {
  BANK_LOAN: 'Khoản vay ngân hàng / tài chính hợp pháp',
  MEDICAL_DEBT: 'Viện phí / chi phí điều trị y tế',
  TUITION_DEBT: 'Học phí / nợ giáo dục',
  HARDSHIP_SUPPORT: 'Hoàn cảnh khó khăn đột xuất',
}

export const DOCUMENT_TYPE_LABELS: Record<DocumentType, string> = {
  DEBT_CONTRACT: 'Hợp đồng vay / Sao kê dư nợ',
  HOSPITAL_BILL: 'Giấy báo viện phí / Hồ sơ bệnh án',
  TUITION_NOTICE: 'Thông báo học phí / Xác nhận nhà trường',
  SETTLEMENT_RECEIPT: 'Biên lai tất toán / Xác nhận địa phương',
  OTHER: 'Chứng từ minh chứng khác',
}

export const CASE_STATUS_META: Record<
  CaseStatus,
  { label: string; badgeClass: string; description: string }
> = {
  PENDING_REVIEW: {
    label: 'Chờ thẩm định',
    badgeClass: 'border-amber-200 bg-amber-50 text-amber-800',
    description: 'Đội ngũ kiểm duyệt đang đối chiếu thông tin và chứng từ gốc.',
  },
  NEED_INFO: {
    label: 'Cần bổ sung',
    badgeClass: 'border-orange-200 bg-orange-50 text-orange-800',
    description: 'Admin yêu cầu bổ sung thêm thông tin hoặc chứng từ rõ nét hơn.',
  },
  APPROVED: {
    label: 'Đã xác nhận công khai',
    badgeClass: 'border-emerald-200 bg-emerald-50 text-emerald-800',
    description: 'Hồ sơ đã được xác nhận và hiển thị công khai cho cộng đồng.',
  },
  REJECTED: {
    label: 'Từ chối',
    badgeClass: 'border-red-200 bg-red-50 text-red-700',
    description: 'Hồ sơ không đáp ứng tiêu chí kiểm duyệt của DebtBridge.',
  },
  COMPLETED: {
    label: 'Đã hoàn thành',
    badgeClass: 'border-teal-200 bg-teal-50 text-teal-800',
    description: 'Hồ sơ đã đạt mục tiêu hỗ trợ và hoàn tất đối soát minh bạch.',
  },
  SUSPENDED: {
    label: 'Tạm ẩn',
    badgeClass: 'border-slate-300 bg-slate-100 text-slate-700',
    description: 'Hồ sơ đang tạm ẩn để rà soát theo quy định cộng đồng.',
  },
}

export function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount)
}

export function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
}
