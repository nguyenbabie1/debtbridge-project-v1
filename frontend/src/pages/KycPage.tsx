import {
  AlertCircle,
  AlertTriangle,
  Building2,
  Camera,
  CheckCircle2,
  Clock,
  CreditCard,
  FileText,
  Loader2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react'
import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { KycStatusBadge } from '../components/KycStatusBadge'
import { useAuth } from '../contexts/AuthContext'
import { api, extractApiError } from '../lib/api'
import type { MyKycResponse } from '../types/kyc'

const VN_BANKS = [
  '',
  'Vietcombank',
  'Techcombank',
  'MB Bank',
  'BIDV',
  'VietinBank',
  'ACB',
  'VPBank',
  'TPBank',
  'Sacombank',
  'Agribank',
]

const MAX_FILE_BYTES = 5 * 1024 * 1024
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp']
const ALLOWED_DOC_TYPES = [...ALLOWED_IMAGE_TYPES, 'application/pdf']

interface FileSlot {
  file: File | null
  previewUrl: string | null
}

export function KycPage() {
  const { user, refreshProfile } = useAuth()
  const [searchParams] = useSearchParams()
  const returnUrl = searchParams.get('returnUrl')

  const [kycData, setKycData] = useState<MyKycResponse | null>(null)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [successMessage, setSuccessMessage] = useState<string | null>(null)

  const [fullNameOnId, setFullNameOnId] = useState(user?.fullName ?? '')
  const [cccdNumber, setCccdNumber] = useState('')
  const [orgName, setOrgName] = useState('')
  const [orgLicenseNumber, setOrgLicenseNumber] = useState('')
  const [bankName, setBankName] = useState('')
  const [bankAccountNumber, setBankAccountNumber] = useState('')
  const [bankAccountHolder, setBankAccountHolder] = useState('')
  const [consentAccepted, setConsentAccepted] = useState(false)

  const [idFront, setIdFront] = useState<FileSlot>({ file: null, previewUrl: null })
  const [idBack, setIdBack] = useState<FileSlot>({ file: null, previewUrl: null })
  const [selfie, setSelfie] = useState<FileSlot>({ file: null, previewUrl: null })
  const [orgDoc, setOrgDoc] = useState<FileSlot>({ file: null, previewUrl: null })

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await api.get<MyKycResponse>('/kyc/me')
        if (!active) return
        setKycData(res.data)
        if (res.data.latestSubmission) {
          setFullNameOnId(res.data.latestSubmission.fullNameOnId)
          setOrgName(res.data.latestSubmission.orgName ?? '')
          setOrgLicenseNumber(res.data.latestSubmission.orgLicenseNumber ?? '')
          setBankName(res.data.latestSubmission.bankName ?? '')
          setBankAccountNumber(res.data.latestSubmission.bankAccountNumber ?? '')
          setBankAccountHolder(res.data.latestSubmission.bankAccountHolder ?? '')
        }
      } catch (err) {
        if (active) setErrorMessage(extractApiError(err).message)
      } finally {
        if (active) setLoading(false)
      }
    })()

    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    return () => {
      if (idFront.previewUrl) URL.revokeObjectURL(idFront.previewUrl)
      if (idBack.previewUrl) URL.revokeObjectURL(idBack.previewUrl)
      if (selfie.previewUrl) URL.revokeObjectURL(selfie.previewUrl)
      if (orgDoc.previewUrl) URL.revokeObjectURL(orgDoc.previewUrl)
    }
  }, [idFront.previewUrl, idBack.previewUrl, selfie.previewUrl, orgDoc.previewUrl])

  const isOrg = (kycData?.expectedKycType ?? (user?.role === 'CHARITY_ORG' ? 'ORGANIZATION' : 'INDIVIDUAL')) === 'ORGANIZATION'

  const handleFileChange = (
    e: ChangeEvent<HTMLInputElement>,
    current: FileSlot,
    setter: (slot: FileSlot) => void,
    allowPdf = false
  ) => {
    setErrorMessage(null)
    const file = e.target.files?.[0]
    if (!file) return

    const allowed = allowPdf ? ALLOWED_DOC_TYPES : ALLOWED_IMAGE_TYPES
    if (!allowed.includes(file.type)) {
      setErrorMessage(
        allowPdf
          ? 'Chỉ hỗ trợ tệp định dạng JPG, PNG, WEBP hoặc PDF.'
          : 'Chỉ hỗ trợ ảnh định dạng JPG, PNG hoặc WEBP.'
      )
      return
    }
    if (file.size > MAX_FILE_BYTES) {
      setErrorMessage('Dung lượng tệp tối đa là 5MB.')
      return
    }
    if (current.previewUrl) {
      URL.revokeObjectURL(current.previewUrl)
    }
    const previewUrl = file.type === 'application/pdf' ? null : URL.createObjectURL(file)
    setter({ file, previewUrl })
  }

  const clearSlot = (current: FileSlot, setter: (slot: FileSlot) => void) => {
    if (current.previewUrl) URL.revokeObjectURL(current.previewUrl)
    setter({ file: null, previewUrl: null })
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setSuccessMessage(null)

    if (!idFront.file || !idBack.file || !selfie.file) {
      setErrorMessage('Vui lòng tải lên đầy đủ 3 ảnh: CCCD mặt trước, CCCD mặt sau và ảnh chân dung cầm CCCD.')
      return
    }
    if (isOrg && !orgDoc.file) {
      setErrorMessage('Tổ chức thiện nguyện cần tải lên Giấy phép hoạt động hoặc Giấy giới thiệu tổ chức.')
      return
    }
    if (!consentAccepted) {
      setErrorMessage('Bạn cần tích chọn đồng ý xử lý dữ liệu xác minh danh tính trước khi gửi.')
      return
    }

    const formData = new FormData()
    formData.append('fullNameOnId', fullNameOnId.trim())
    formData.append('cccdNumber', cccdNumber.trim())
    if (isOrg) {
      formData.append('orgName', orgName.trim())
      formData.append('orgLicenseNumber', orgLicenseNumber.trim())
      if (orgDoc.file) formData.append('orgDocument', orgDoc.file)
    }
    if (bankName.trim()) formData.append('bankName', bankName.trim())
    if (bankAccountNumber.trim()) formData.append('bankAccountNumber', bankAccountNumber.trim())
    if (bankAccountHolder.trim()) formData.append('bankAccountHolder', bankAccountHolder.trim())
    formData.append('consentAccepted', String(consentAccepted))
    formData.append('idFront', idFront.file)
    formData.append('idBack', idBack.file)
    formData.append('selfie', selfie.file)

    setSubmitting(true)
    try {
      const res = await api.post<MyKycResponse>('/kyc/submit', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      })
      setKycData(res.data)
      setCccdNumber('')
      setSuccessMessage('Đã nộp hồ sơ xác minh KYC thành công! Trạng thái đã chuyển sang Chờ duyệt.')
      await refreshProfile()
    } catch (err) {
      setErrorMessage(extractApiError(err).message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) {
    return (
      <div className="flex min-h-[45vh] items-center justify-center">
        <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
      </div>
    )
  }

  const currentStatus = kycData?.kycStatus ?? user?.kycStatus ?? 'UNVERIFIED'
  const canSubmit = currentStatus === 'UNVERIFIED' || currentStatus === 'REJECTED'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              {isOrg ? <Building2 className="h-6 w-6" /> : <ShieldCheck className="h-6 w-6" />}
            </div>
            <div>
              <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">
                {isOrg
                  ? 'Xác minh Tổ chức thiện nguyện (KYC Tổ chức)'
                  : 'Xác minh Danh tính Cá nhân (KYC)'}
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Trụ cột 1 — Xác minh: Giấy tờ lưu trong kho bảo mật riêng tư, chỉ Kiểm duyệt viên
                truy cập qua link tạm 10 phút.
              </p>
            </div>
          </div>
          <KycStatusBadge status={currentStatus} />
        </div>
      </section>

      {successMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
          <span>{successMessage}</span>
        </div>
      )}

      {errorMessage && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-800">
          <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <span>{errorMessage}</span>
        </div>
      )}

      {currentStatus === 'APPROVED' && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50 p-6 space-y-4">
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-6 w-6 shrink-0 text-brand-600" />
            <div>
              <h2 className="text-base font-bold text-brand-900">
                {isOrg
                  ? 'Tổ chức của bạn đã được gắn nhãn "Tổ chức đã xác minh"'
                  : 'Tài khoản của bạn đã được xác minh KYC thành công'}
              </h2>
              <p className="mt-1 text-sm text-brand-800">
                {kycData?.latestSubmission?.orgName && (
                  <>
                    Tổ chức: <strong>{kycData.latestSubmission.orgName}</strong> ·{' '}
                  </>
                )}
                CCCD đã xác thực ({kycData?.latestSubmission?.cccdMasked})
              </p>
            </div>
          </div>
          <div className="flex flex-wrap gap-3">
            {returnUrl && returnUrl.startsWith('/') && !returnUrl.startsWith('//') && (
              <Link
                to={returnUrl}
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Quay lại bước trước
              </Link>
            )}
            <Link
              to="/requests/new"
              className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
            >
              {isOrg ? 'Đăng hồ sơ bảo lãnh' : 'Tạo hồ sơ hỗ trợ'}
            </Link>
            <Link
              to="/profile"
              className="rounded-xl border border-brand-200 bg-white px-4 py-2.5 text-sm font-semibold text-brand-800 hover:bg-brand-100/50"
            >
              Về Hồ sơ cá nhân
            </Link>
          </div>
        </section>
      )}

      {currentStatus === 'PENDING' && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50 p-6 space-y-2">
          <div className="flex items-start gap-3">
            <Clock className="mt-0.5 h-6 w-6 shrink-0 text-amber-600" />
            <div>
              <h2 className="text-base font-bold text-amber-900">
                Hồ sơ xác minh đang chờ kiểm duyệt viên thẩm định
              </h2>
              <p className="mt-1 text-sm text-amber-800">
                {kycData?.latestSubmission?.orgName && (
                  <>
                    Tổ chức: <strong>{kycData.latestSubmission.orgName}</strong> ·{' '}
                  </>
                )}
                Người đại diện/Cá nhân: <strong>{kycData?.latestSubmission?.fullNameOnId}</strong> ·
                CCCD: <span className="font-money">{kycData?.latestSubmission?.cccdMasked}</span>
              </p>
            </div>
          </div>
        </section>
      )}

      {currentStatus === 'REJECTED' && kycData?.latestSubmission?.rejectionReason && (
        <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-bold">Hồ sơ KYC trước đó bị từ chối</p>
            <p className="mt-1 text-red-800">
              <strong>Lý do:</strong> {kycData.latestSubmission.rejectionReason}
            </p>
          </div>
        </div>
      )}

      {canSubmit && (
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Daily Verification Code */}
          <section className="rounded-2xl border border-brand-200 bg-brand-50/70 p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-xs font-semibold tracking-wider text-brand-800 uppercase">
                  Mã xác thực hôm nay (Ghi ra giấy khi chụp ảnh chân dung)
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Viết rõ mã bên phải ra giấy trắng, cầm cùng CCCD mặt trước khi chụp selfie để
                  chống giả mạo.
                </p>
              </div>
              <div className="rounded-xl border border-brand-300 bg-white px-4 py-2.5 shadow-xs">
                <span className="font-money text-lg font-bold tracking-wider text-navy-900">
                  {kycData?.dailyVerificationCode || 'DB-TODAY'}
                </span>
              </div>
            </div>
          </section>

          {/* Organization Info (only for CHARITY_ORG) */}
          {isOrg && (
            <section className="rounded-2xl border border-emerald-200 bg-surface p-6 shadow-xs space-y-4">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <Building2 className="h-5 w-5 text-brand-600" />
                <h2 className="text-base font-bold text-navy-900">
                  Thông tin Tổ chức thiện nguyện (Bắt buộc)
                </h2>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-900">
                    Tên tổ chức / Quỹ thiện nguyện *
                  </label>
                  <input
                    type="text"
                    required
                    value={orgName}
                    onChange={(e) => setOrgName(e.target.value)}
                    placeholder="Quỹ Thiện Nguyện Ánh Dương"
                    className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-navy-900">
                    Số giấy phép / Quyết định thành lập *
                  </label>
                  <input
                    type="text"
                    required
                    value={orgLicenseNumber}
                    onChange={(e) => setOrgLicenseNumber(e.target.value)}
                    placeholder="GP-2026-001/BNV"
                    className="font-money h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                  />
                </div>
              </div>

              <div>
                <p className="mb-1.5 text-sm font-medium text-navy-900">
                  Giấy phép hoạt động / Giấy giới thiệu đại diện (JPG, PNG, WEBP hoặc PDF ≤ 5MB) *
                </p>
                {orgDoc.file ? (
                  <div className="flex items-center justify-between rounded-xl border border-brand-200 bg-brand-50/50 p-3">
                    <div className="flex items-center gap-2.5 text-sm font-medium text-navy-900">
                      <FileText className="h-5 w-5 text-brand-700" />
                      <span className="truncate">{orgDoc.file.name}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => clearSlot(orgDoc, setOrgDoc)}
                      className="rounded-lg p-1 text-slate-500 hover:bg-red-50 hover:text-red-600 cursor-pointer"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <label
                    htmlFor="kyc-org-doc"
                    className="flex h-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-slate-300 bg-slate-50 text-slate-600 hover:border-brand-500 hover:text-brand-700"
                  >
                    <Upload className="h-5 w-5" />
                    <span className="text-xs font-semibold">Tải lên giấy phép / giấy giới thiệu</span>
                  </label>
                )}
                <input
                  id="kyc-org-doc"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  onChange={(e) => handleFileChange(e, orgDoc, setOrgDoc, true)}
                  className="hidden"
                />
              </div>
            </section>
          )}

          {/* Identity Info */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <CreditCard className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-navy-900">
                {isOrg ? 'Thông tin CCCD Người đại diện' : '1. Thông tin CCCD Cá nhân'}
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900">
                  Họ và tên thật trên CCCD *
                </label>
                <input
                  type="text"
                  required
                  value={fullNameOnId}
                  onChange={(e) => setFullNameOnId(e.target.value)}
                  placeholder="Nguyễn Văn A"
                  className="h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-navy-900">
                  Số CCCD (đúng 12 chữ số) *
                </label>
                <input
                  type="text"
                  required
                  maxLength={12}
                  inputMode="numeric"
                  value={cccdNumber}
                  onChange={(e) => setCccdNumber(e.target.value.replace(/\D/g, ''))}
                  placeholder="079099001234"
                  className="font-money h-11 w-full rounded-xl border border-slate-300 bg-white px-3.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                />
                <p className="mt-1 text-xs text-slate-500">
                  Được băm HMAC-SHA256 chống tạo nhiều tài khoản, không hiển thị công khai.
                </p>
              </div>
            </div>

            {/* Optional Bank Reference (not required in v2.0 no-custody model) */}
            <div className="border-t border-slate-100 pt-4">
              <p className="mb-2 text-xs font-semibold text-slate-500 uppercase">
                Thông tin tài khoản ngân hàng (Không bắt buộc — chỉ dùng đối chiếu tham khảo)
              </p>
              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                >
                  <option value="">-- Chọn ngân hàng --</option>
                  {VN_BANKS.filter(Boolean).map((bank) => (
                    <option key={bank} value={bank}>
                      {bank}
                    </option>
                  ))}
                </select>
                <input
                  type="text"
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value.trim())}
                  placeholder="Số tài khoản (tùy chọn)"
                  className="font-money h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm outline-none focus:border-brand-600"
                />
                <input
                  type="text"
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  placeholder="Tên chủ TK (tùy chọn)"
                  className="h-10 rounded-xl border border-slate-300 bg-white px-3 text-sm uppercase outline-none focus:border-brand-600"
                />
              </div>
            </div>
          </section>

          {/* 3 Image Uploads with Preview */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
              <Camera className="h-5 w-5 text-brand-600" />
              <h2 className="text-base font-bold text-navy-900">
                2. Tải lên 3 ảnh xác thực CCCD (JPG/PNG/WEBP, tối đa 5MB/ảnh)
              </h2>
            </div>

            <div className="grid gap-4 sm:grid-cols-3">
              {[
                {
                  id: 'kyc-front',
                  title: 'CCCD Mặt trước *',
                  hint: 'Rõ 4 góc, không lóa sáng',
                  slot: idFront,
                  setter: setIdFront,
                },
                {
                  id: 'kyc-back',
                  title: 'CCCD Mặt sau *',
                  hint: 'Rõ ngày cấp, đặc điểm',
                  slot: idBack,
                  setter: setIdBack,
                },
                {
                  id: 'kyc-selfie',
                  title: 'Chân dung cầm CCCD + Mã *',
                  hint: `Cầm giấy ghi mã ${kycData?.dailyVerificationCode ?? ''}`,
                  slot: selfie,
                  setter: setSelfie,
                },
              ].map((item) => (
                <div
                  key={item.id}
                  className="flex flex-col rounded-xl border border-dashed border-slate-300 bg-slate-50/70 p-3"
                >
                  <p className="text-xs font-bold text-navy-900">{item.title}</p>
                  <p className="mb-2 text-[11px] text-slate-500">{item.hint}</p>

                  {item.slot.previewUrl ? (
                    <div className="relative overflow-hidden rounded-lg border border-slate-200 bg-white">
                      <img
                        src={item.slot.previewUrl}
                        alt={item.title}
                        className="h-36 w-full object-cover"
                      />
                      <button
                        type="button"
                        onClick={() => clearSlot(item.slot, item.setter)}
                        aria-label="Xóa ảnh"
                        className="absolute top-1.5 right-1.5 rounded-full bg-navy-900/80 p-1 text-white hover:bg-red-600 cursor-pointer"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <label
                      htmlFor={item.id}
                      className="flex h-36 cursor-pointer flex-col items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 transition-colors hover:border-brand-400 hover:text-brand-700"
                    >
                      <Upload className="h-5 w-5" />
                      <span className="text-xs font-semibold">Chọn ảnh tải lên</span>
                    </label>
                  )}

                  <input
                    id={item.id}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={(e) => handleFileChange(e, item.slot, item.setter)}
                    className="hidden"
                  />
                </div>
              ))}
            </div>
          </section>

          {/* Consent & Submit */}
          <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
            <label className="flex cursor-pointer items-start gap-3 text-sm text-slate-700">
              <input
                type="checkbox"
                checked={consentAccepted}
                onChange={(e) => setConsentAccepted(e.target.checked)}
                className="mt-1 h-4 w-4 rounded border-slate-300 accent-brand-600"
              />
              <span>
                Tôi cam kết thông tin và giấy tờ cung cấp là chính chủ, trung thực và đồng ý cho{' '}
                <strong>DebtBridge</strong> lưu trữ bảo mật trong kho riêng tư để phục vụ thẩm
                định xác minh (KYC).
              </span>
            </label>

            <button
              type="submit"
              disabled={submitting}
              className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Đang tải giấy tờ bảo mật & gửi hồ sơ KYC...
                </>
              ) : (
                <>
                  <ShieldCheck className="h-4 w-4" />
                  Gửi hồ sơ Xác minh KYC
                </>
              )}
            </button>
          </section>
        </form>
      )}
    </div>
  )
}
