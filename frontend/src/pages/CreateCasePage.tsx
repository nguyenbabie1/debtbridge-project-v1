import {
  AlertCircle,
  CheckCircle2,
  FilePlus2,
  FileText,
  Lock,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react'
import { useMemo, useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { KycStatusBadge } from '../components/KycStatusBadge'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError } from '../lib/api'
import {
  CASE_CATEGORY_LABELS,
  CASE_TYPE_LABELS,
  DOCUMENT_TYPE_LABELS,
  formatFileSize,
  formatVnd,
  type CaseCategory,
  type CaseResponse,
  type CaseType,
  type DocumentType,
} from '../types/cases'

const MAX_FILE_SIZE = 10 * 1024 * 1024 // 10MB
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'application/pdf']

function getDefaultDeadlineDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 30)
  return date.toISOString().slice(0, 10)
}

function getTomorrowDate(): string {
  const date = new Date()
  date.setDate(date.getDate() + 1)
  return date.toISOString().slice(0, 10)
}

export function CreateCasePage() {
  const { user } = useAuth()
  const navigate = useNavigate()

  const isCharityOrg = user?.role === 'CHARITY_ORG'
  const isKycApproved = user?.kycStatus === 'APPROVED'

  const availableCaseTypes = useMemo<CaseType[]>(() => {
    if (isCharityOrg) {
      return ['CHARITY_GUARANTEED', 'HARDSHIP', 'DEBT_REPAYMENT']
    }
    return ['DEBT_REPAYMENT', 'HARDSHIP']
  }, [isCharityOrg])

  const [caseType, setCaseType] = useState<CaseType>(
    isCharityOrg ? 'CHARITY_GUARANTEED' : 'DEBT_REPAYMENT'
  )
  const [category, setCategory] = useState<CaseCategory>('MEDICAL_DEBT')
  const [title, setTitle] = useState('')
  const [story, setStory] = useState('')
  const [provinceDistrict, setProvinceDistrict] = useState('')
  const [targetAmount, setTargetAmount] = useState('')
  const [deadlineDate, setDeadlineDate] = useState(getDefaultDeadlineDate)
  const [minDeadlineDate] = useState(getTomorrowDate)
  const [docType, setDocType] = useState<DocumentType>('DEBT_CONTRACT')
  const [selectedFiles, setSelectedFiles] = useState<File[]>([])

  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [uploadWarning, setUploadWarning] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})
  const [createdCase, setCreatedCase] = useState<CaseResponse | null>(null)

  const parsedAmount = Number(targetAmount.replace(/[^\d]/g, '')) || 0

  const handleFilesSelected = (fileList: FileList | null) => {
    if (!fileList) return
    const nextFiles: File[] = [...selectedFiles]
    const errors: string[] = []

    Array.from(fileList).forEach((file) => {
      if (!ALLOWED_MIME_TYPES.includes(file.type)) {
        errors.push(`"${file.name}" không đúng định dạng (chỉ hỗ trợ JPG, PNG, WEBP, PDF).`)
        return
      }
      if (file.size > MAX_FILE_SIZE) {
        errors.push(`"${file.name}" vượt quá giới hạn 10MB.`)
        return
      }
      if (nextFiles.length >= 10) {
        errors.push('Tối đa 10 tệp chứng từ cho mỗi lần tải lên.')
        return
      }
      nextFiles.push(file)
    })

    setSelectedFiles(nextFiles)
    if (errors.length > 0) {
      setErrorMessage(errors.join(' '))
    } else {
      setErrorMessage(null)
    }
  }

  const removeFileAt = (idx: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== idx))
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!isKycApproved) return

    setErrorMessage(null)
    setFieldErrors({})

    if (parsedAmount < 500_000 || parsedAmount > 2_000_000_000) {
      setFieldErrors({ targetAmount: 'Mức tiền cần hỗ trợ phải từ 500.000 VNĐ đến 2.000.000.000 VNĐ.' })
      return
    }

    setSubmitting(true)
    try {
      const deadlineIso = new Date(`${deadlineDate}T23:59:59+07:00`).toISOString()

      const createRes = await api.post<CaseResponse>('/cases', {
        caseType,
        category,
        title: title.trim(),
        story: story.trim(),
        provinceDistrict: provinceDistrict.trim(),
        targetAmount: parsedAmount,
        deadlineAt: deadlineIso,
      })

      let finalCase = createRes.data

      if (selectedFiles.length > 0) {
        try {
          const formData = new FormData()
          formData.append('docType', docType)
          selectedFiles.forEach((f) => formData.append('files', f))

          const uploadRes = await api.post(`/cases/${finalCase.id}/documents`, formData, {
            headers: { 'Content-Type': 'multipart/form-data' },
            timeout: 30000,
          })
          finalCase = { ...finalCase, documents: uploadRes.data }
        } catch (uploadErr) {
          const parsedUpload = extractApiError(uploadErr)
          setUploadWarning(
            `Hồ sơ #${finalCase.id} đã được tạo thành công, nhưng việc tải chứng từ gặp lỗi: ${parsedUpload.message}. Vui lòng tải bổ sung chứng từ tại trang Hồ sơ đã đăng để tránh tạo trùng hồ sơ.`
          )
        }
      }

      setCreatedCase(finalCase)
    } catch (err) {
      const parsed = extractApiError(err)
      setErrorMessage(parsed.message)
      setFieldErrors(parsed.fieldErrors)
    } finally {
      setSubmitting(false)
    }
  }

  if (createdCase) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-emerald-200 bg-surface p-6 shadow-sm sm:p-8">
        <div className="flex items-start gap-4">
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <CheckCircle2 className="h-6 w-6" />
          </div>
          <div className="flex-1">
            <h1 className="text-xl font-bold text-navy-900">
              Hồ sơ #{createdCase.id} đã được gửi thẩm định!
            </h1>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
              Hồ sơ <strong>{createdCase.title}</strong> đang ở trạng thái{' '}
              <span className="font-semibold text-amber-700">Chờ thẩm định</span>. Quản trị viên sẽ
              đối chiếu chứng từ và thông báo kết quả (Duyệt công khai / Yêu cầu bổ sung) tại trang
              Quản lý hồ sơ.
            </p>
            {uploadWarning && (
              <div className="mt-4 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-900">
                <p className="font-semibold">Cần tải bổ sung chứng từ:</p>
                <p className="mt-1">{uploadWarning}</p>
              </div>
            )}
            {createdCase.riskFlags.length > 0 && (
              <div className="mt-4 rounded-xl border border-amber-200 bg-amber-50 p-3.5 text-xs text-amber-900">
                <p className="font-semibold">Lưu ý từ hệ thống kiểm tra tự động:</p>
                <ul className="mt-1 list-disc space-y-1 pl-4">
                  {createdCase.riskFlags.map((flag, i) => (
                    <li key={i}>{flag}</li>
                  ))}
                </ul>
              </div>
            )}
            <div className="mt-6 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => navigate('/my-cases')}
                className="rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700 cursor-pointer"
              >
                Theo dõi hồ sơ của tôi
              </button>
              <button
                type="button"
                onClick={() => {
                  setCreatedCase(null)
                  setTitle('')
                  setStory('')
                  setTargetAmount('')
                  setSelectedFiles([])
                }}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Tạo hồ sơ khác
              </button>
            </div>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Page Header */}
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-2xl border border-slate-200 bg-surface p-6 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <FilePlus2 className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">
              {isCharityOrg ? 'Đăng hồ sơ tổ chức bảo lãnh' : 'Tạo hồ sơ đề nghị hỗ trợ'}
            </h1>
            <p className="mt-1 text-sm text-slate-600">
              Cung cấp trung thực hoàn cảnh & chứng từ hợp pháp. Thông tin nhạy cảm (CCCD, SĐT, địa
              chỉ chi tiết) sẽ được hệ thống tự động che khi hiển thị công khai.
            </p>
          </div>
        </div>
        <Link
          to="/my-cases"
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-navy-900 hover:border-brand-200 hover:bg-brand-50"
        >
          <FileText className="h-4 w-4 text-brand-600" />
          Hồ sơ đã đăng
        </Link>
      </div>

      {/* Hard KYC Guard Banner */}
      {!isKycApproved && user && (
        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-6 shadow-sm">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
              <Lock className="h-5 w-5" />
            </div>
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-base font-bold text-amber-950">
                  Chức năng tạo hồ sơ đang bị khóa do chưa hoàn tất KYC
                </h2>
                <KycStatusBadge status={user.kycStatus} compact />
              </div>
              <p className="text-sm leading-relaxed text-amber-900">
                {user.kycStatus === 'PENDING'
                  ? 'Hồ sơ xác minh danh tính (KYC) của bạn đang chờ Admin thẩm định. Bạn sẽ có thể tạo hồ sơ ngay sau khi KYC đạt trạng thái Đã xác minh.'
                  : user.kycStatus === 'REJECTED'
                    ? 'Hồ sơ KYC trước đó của bạn bị từ chối. Vui lòng cập nhật lại giấy tờ theo lý do từ chối và nộp lại để mở khóa tính năng này.'
                    : 'Để bảo vệ cộng đồng thiện nguyện khỏi giả mạo, chỉ tài khoản đã xác minh danh tính (KYC APPROVED) mới được phép đăng hồ sơ hỗ trợ.'}
              </p>
              <div className="pt-2">
                <Link
                  to="/kyc"
                  className="inline-flex items-center gap-2 rounded-lg bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  <ShieldCheck className="h-4 w-4" />
                  {user.kycStatus === 'PENDING' ? 'Xem trạng thái KYC' : 'Đi tới xác minh KYC ngay'}
                </Link>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Main Form */}
      <form
        onSubmit={handleSubmit}
        className={`space-y-6 rounded-2xl border border-slate-200 bg-surface p-6 shadow-sm ${
          !isKycApproved ? 'pointer-events-none select-none opacity-55' : ''
        }`}
      >
        {errorMessage && (
          <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Row 1: Case Type & Category */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="caseType" className="mb-1.5 block text-sm font-semibold text-navy-900">
              Loại hồ sơ <span className="text-red-500">*</span>
            </label>
            <select
              id="caseType"
              value={caseType}
              onChange={(e) => setCaseType(e.target.value as CaseType)}
              disabled={!isKycApproved}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
            >
              {availableCaseTypes.map((type) => (
                <option key={type} value={type}>
                  {CASE_TYPE_LABELS[type]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="category" className="mb-1.5 block text-sm font-semibold text-navy-900">
              Danh mục hoàn cảnh <span className="text-red-500">*</span>
            </label>
            <select
              id="category"
              value={category}
              onChange={(e) => setCategory(e.target.value as CaseCategory)}
              disabled={!isKycApproved}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
            >
              {(Object.keys(CASE_CATEGORY_LABELS) as CaseCategory[]).map((cat) => (
                <option key={cat} value={cat}>
                  {CASE_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Title */}
        <div>
          <label htmlFor="title" className="mb-1.5 block text-sm font-semibold text-navy-900">
            Tiêu đề hồ sơ <span className="text-red-500">*</span>
          </label>
          <input
            id="title"
            type="text"
            required
            minLength={10}
            maxLength={180}
            disabled={!isKycApproved}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="VD: Hỗ trợ thanh toán viện phí phẫu thuật tim cho bé Nguyễn Minh A"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
          />
          {fieldErrors.title && <p className="mt-1 text-xs text-red-600">{fieldErrors.title}</p>}
        </div>

        {/* Amount & Deadline */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="targetAmount"
              className="mb-1.5 block text-sm font-semibold text-navy-900"
            >
              Mức tiền cần hỗ trợ (VNĐ) <span className="text-red-500">*</span>
            </label>
            <input
              id="targetAmount"
              type="text"
              inputMode="numeric"
              required
              disabled={!isKycApproved}
              value={targetAmount}
              onChange={(e) => setTargetAmount(e.target.value.replace(/[^\d]/g, ''))}
              placeholder="VD: 25000000"
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 font-mono text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
            />
            <p className="mt-1 text-xs text-slate-500">
              {parsedAmount > 0 ? `Tương đương: ${formatVnd(parsedAmount)}` : 'Tối thiểu 500.000 VNĐ'}
            </p>
            {fieldErrors.targetAmount && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.targetAmount}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="deadlineDate"
              className="mb-1.5 block text-sm font-semibold text-navy-900"
            >
              Hạn cần hỗ trợ <span className="text-red-500">*</span>
            </label>
            <input
              id="deadlineDate"
              type="date"
              required
              disabled={!isKycApproved}
              min={minDeadlineDate}
              value={deadlineDate}
              onChange={(e) => setDeadlineDate(e.target.value)}
              className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
            />
            {fieldErrors.deadlineAt && (
              <p className="mt-1 text-xs text-red-600">{fieldErrors.deadlineAt}</p>
            )}
          </div>
        </div>

        {/* Province / District */}
        <div>
          <label
            htmlFor="provinceDistrict"
            className="mb-1.5 block text-sm font-semibold text-navy-900"
          >
            Khu vực (Quận/Huyện, Tỉnh/Thành phố) <span className="text-red-500">*</span>
          </label>
          <input
            id="provinceDistrict"
            type="text"
            required
            minLength={3}
            maxLength={150}
            disabled={!isKycApproved}
            value={provinceDistrict}
            onChange={(e) => setProvinceDistrict(e.target.value)}
            placeholder="VD: Quận Hải Châu, TP. Đà Nẵng (không cần ghi số nhà)"
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
          />
          {fieldErrors.provinceDistrict && (
            <p className="mt-1 text-xs text-red-600">{fieldErrors.provinceDistrict}</p>
          )}
        </div>

        {/* Story */}
        <div>
          <label htmlFor="story" className="mb-1.5 block text-sm font-semibold text-navy-900">
            Mô tả hoàn cảnh / lý do nợ chi tiết <span className="text-red-500">*</span>
          </label>
          <textarea
            id="story"
            rows={6}
            required
            minLength={30}
            maxLength={5000}
            disabled={!isKycApproved}
            value={story}
            onChange={(e) => setStory(e.target.value)}
            placeholder="Trình bày rõ nguồn gốc khoản nợ hợp pháp hoặc hoàn cảnh khó khăn hiện tại, tên bệnh viện/trường học/tổ chức tài chính (nếu có) và phương án dự kiến..."
            className="w-full rounded-xl border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-navy-900 focus:border-brand-600 focus:ring-2 focus:ring-brand-600/20 focus:outline-none"
          />
          <div className="mt-1 flex items-center justify-between text-xs text-slate-500">
            <span>Không chấp nhận nợ cờ bạc, tín dụng đen hoặc đầu tư rủi ro.</span>
            <span>{story.length}/5000</span>
          </div>
          {fieldErrors.story && <p className="mt-1 text-xs text-red-600">{fieldErrors.story}</p>}
        </div>

        {/* Evidence Upload */}
        <div className="rounded-xl border border-slate-200 bg-slate-50 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-semibold text-navy-900">
                Chứng từ minh chứng (Ảnh JPG/PNG/WEBP hoặc PDF, tối đa 10MB/tệp)
              </h3>
              <p className="text-xs text-slate-500">
                Đính kèm hợp đồng vay, giấy báo viện phí/học phí hoặc xác nhận hoàn cảnh để tăng tốc
                độ thẩm định.
              </p>
            </div>
            <select
              aria-label="Loại chứng từ"
              value={docType}
              onChange={(e) => setDocType(e.target.value as DocumentType)}
              disabled={!isKycApproved}
              className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-navy-900"
            >
              {(Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]).map((dt) => (
                <option key={dt} value={dt}>
                  {DOCUMENT_TYPE_LABELS[dt]}
                </option>
              ))}
            </select>
          </div>

          <label className="mt-3 flex cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white px-4 py-6 text-center transition-colors hover:border-brand-500 hover:bg-brand-50/30">
            <Upload className="h-6 w-6 text-brand-600" />
            <span className="mt-2 text-sm font-medium text-navy-900">
              Chọn tệp chứng từ từ máy tính
            </span>
            <span className="mt-0.5 text-xs text-slate-500">
              Hỗ trợ nhiều tệp cùng lúc (JPG, PNG, WEBP, PDF)
            </span>
            <input
              type="file"
              multiple
              disabled={!isKycApproved}
              accept=".jpg,.jpeg,.png,.webp,.pdf"
              onChange={(e) => handleFilesSelected(e.target.files)}
              className="hidden"
            />
          </label>

          {selectedFiles.length > 0 && (
            <ul className="mt-3 space-y-2">
              {selectedFiles.map((file, idx) => (
                <li
                  key={`${file.name}-${idx}`}
                  className="flex items-center justify-between gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <FileText className="h-4 w-4 shrink-0 text-brand-600" />
                    <span className="truncate font-medium text-navy-900">{file.name}</span>
                    <span className="shrink-0 text-slate-500">({formatFileSize(file.size)})</span>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeFileAt(idx)}
                    aria-label="Xóa tệp"
                    className="rounded p-1 text-slate-400 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Privacy Notice */}
        <div className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50/60 p-3.5 text-xs text-navy-900">
          <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-brand-700" />
          <p>
            <strong>Cam kết bảo vệ dữ liệu cá nhân:</strong> DebtBridge không giữ tiền trung gian.
            Số điện thoại, số CCCD và địa chỉ cụ thể của bạn sẽ tự động được ẩn khi hiển thị công
            khai, chỉ chia sẻ có kiểm soát khi có người hỗ trợ xác nhận kết nối qua hệ thống.
          </p>
        </div>

        {/* Submit Button */}
        <div className="flex items-center justify-end gap-3 pt-2">
          <Link
            to="/my-cases"
            className="rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Hủy
          </Link>
          <button
            type="submit"
            disabled={!isKycApproved || submitting}
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:bg-slate-300 cursor-pointer"
          >
            {submitting ? 'Đang gửi hồ sơ...' : 'Gửi hồ sơ thẩm định'}
          </button>
        </div>
      </form>
    </div>
  )
}
