import {
  AlertCircle,
  CheckCircle2,
  Clock,
  Eye,
  Loader2,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react'
import { useCallback, useEffect, useState } from 'react'
import { KycStatusBadge } from '../components/KycStatusBadge'
import { RoleBadge } from '../components/RoleBadge'
import { api, extractApiError } from '../lib/api'
import type { AdminKycDetail, AdminKycItem, KycVerificationStatus } from '../types/kyc'

type FilterTab = KycVerificationStatus | 'ALL'

export function AdminKycPage() {
  const [filter, setFilter] = useState<FilterTab>('PENDING')
  const [items, setItems] = useState<AdminKycItem[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [detail, setDetail] = useState<AdminKycDetail | null>(null)

  const [loadingList, setLoadingList] = useState(true)
  const [loadingDetail, setLoadingDetail] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMsg, setErrorMsg] = useState<string | null>(null)
  const [actionMsg, setActionMsg] = useState<string | null>(null)

  const [checkClearId, setCheckClearId] = useState(false)
  const [checkBankMatch, setCheckBankMatch] = useState(false)
  const [checkSelfieCode, setCheckSelfieCode] = useState(false)
  const [rejectionReason, setRejectionReason] = useState('')
  const [zoomImage, setZoomImage] = useState<{ title: string; url: string } | null>(null)

  const fetchList = useCallback(async (tab: FilterTab) => {
    setLoadingList(true)
    setErrorMsg(null)
    try {
      const params = tab === 'ALL' ? {} : { status: tab }
      const res = await api.get<AdminKycItem[]>('/admin/kyc', { params })
      setItems(res.data)
      if (res.data.length > 0) {
        setSelectedId((prev) => (res.data.some((i) => i.id === prev) ? prev : res.data[0].id))
      } else {
        setSelectedId(null)
        setDetail(null)
      }
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    } finally {
      setLoadingList(false)
    }
  }, [])

  useEffect(() => {
    void fetchList(filter)
  }, [filter, fetchList])

  useEffect(() => {
    if (!selectedId) return
    let active = true
    setLoadingDetail(true)
    setActionMsg(null)
    setCheckClearId(false)
    setCheckBankMatch(false)
    setCheckSelfieCode(false)
    setRejectionReason('')

    ;(async () => {
      try {
        const res = await api.get<AdminKycDetail>(`/admin/kyc/${selectedId}`)
        if (active) setDetail(res.data)
      } catch (err) {
        if (active) setErrorMsg(extractApiError(err).message)
      } finally {
        if (active) setLoadingDetail(false)
      }
    })()

    return () => {
      active = false
    }
  }, [selectedId])

  const handleReview = async (decision: 'APPROVED' | 'REJECTED') => {
    if (!detail) return
    setErrorMsg(null)
    setActionMsg(null)

    if (decision === 'APPROVED' && (!checkClearId || !checkBankMatch || !checkSelfieCode)) {
      setErrorMsg('Vui lòng tick xác nhận đủ 3 mục trong Checklist đối chiếu trước khi Duyệt KYC.')
      return
    }
    if (decision === 'REJECTED' && !rejectionReason.trim()) {
      setErrorMsg('Vui lòng nhập lý do từ chối cụ thể để người dùng biết cách bổ sung.')
      return
    }

    setSubmitting(true)
    try {
      await api.patch(`/admin/kyc/${detail.id}/review`, {
        decision,
        rejectionReason: decision === 'REJECTED' ? rejectionReason.trim() : null,
      })
      setActionMsg(
        decision === 'APPROVED'
          ? `Đã phê duyệt KYC #${detail.id} (${detail.fullNameOnId}) và ghi audit_logs.`
          : `Đã từ chối KYC #${detail.id} (${detail.fullNameOnId}) và ghi audit_logs.`
      )
      await fetchList(filter)
    } catch (err) {
      setErrorMsg(extractApiError(err).message)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-brand-200">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900">Hàng đợi Thẩm định KYC</h1>
            <p className="text-xs text-slate-500">
              Đối chiếu ảnh CCCD (Signed URL 10 phút) với tên chủ tài khoản ngân hàng & ghi nhật ký
              audit_logs.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void fetchList(filter)}
          className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loadingList ? 'animate-spin' : ''}`} />
          Tải lại hàng đợi
        </button>
      </div>

      {/* Filter Tabs */}
      <div className="flex flex-wrap gap-2">
        {(
          [
            { key: 'PENDING', label: 'Chờ duyệt' },
            { key: 'APPROVED', label: 'Đã duyệt' },
            { key: 'REJECTED', label: 'Đã từ chối' },
            { key: 'ALL', label: 'Tất cả' },
          ] as { key: FilterTab; label: string }[]
        ).map((t) => (
          <button
            key={t.key}
            type="button"
            onClick={() => setFilter(t.key)}
            className={`rounded-xl px-4 py-2 text-sm font-semibold transition-colors cursor-pointer ${
              filter === t.key
                ? 'bg-navy-900 text-white shadow-xs'
                : 'border border-slate-200 bg-surface text-slate-600 hover:bg-slate-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {actionMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-3.5 text-sm font-medium text-brand-900">
          <CheckCircle2 className="h-4 w-4 shrink-0 text-brand-600" />
          <span>{actionMsg}</span>
        </div>
      )}

      {errorMsg && (
        <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm font-medium text-red-800">
          <AlertCircle className="h-4 w-4 shrink-0 text-red-600" />
          <span>{errorMsg}</span>
        </div>
      )}

      {/* Split Workspace */}
      <div className="grid gap-5 lg:grid-cols-12">
        {/* Left Queue */}
        <div className="space-y-2.5 lg:col-span-4">
          {loadingList ? (
            <div className="flex h-40 items-center justify-center rounded-2xl border border-slate-200 bg-surface">
              <Loader2 className="h-6 w-6 animate-spin text-brand-600" />
            </div>
          ) : items.length === 0 ? (
            <div className="rounded-2xl border border-slate-200 bg-surface p-6 text-center text-sm text-slate-500">
              Không có hồ sơ KYC nào trong mục này.
            </div>
          ) : (
            items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedId(item.id)}
                className={`w-full rounded-2xl border p-4 text-left transition-all cursor-pointer ${
                  selectedId === item.id
                    ? 'border-brand-600 bg-brand-50/50 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-surface hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-navy-900">{item.fullNameOnId}</span>
                  <KycStatusBadge status={item.status} compact />
                </div>
                <p className="mt-1 text-xs text-slate-500">{item.userEmail}</p>
                <div className="mt-2.5 flex flex-wrap items-center justify-between gap-2">
                  <RoleBadge role={item.userRole} />
                  <span className="font-money text-xs text-slate-500">{item.cccdMasked}</span>
                </div>
              </button>
            ))
          )}
        </div>

        {/* Right Detail Inspection */}
        <div className="lg:col-span-8">
          {loadingDetail ? (
            <div className="flex h-64 items-center justify-center rounded-2xl border border-slate-200 bg-surface">
              <Loader2 className="h-7 w-7 animate-spin text-brand-600" />
            </div>
          ) : !detail ? (
            <div className="rounded-2xl border border-slate-200 bg-surface p-10 text-center text-sm text-slate-500">
              Chọn một hồ sơ KYC ở danh sách bên trái để xem ảnh và đối chiếu thông tin.
            </div>
          ) : (
            <div className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-6">
              {/* Detail Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="text-lg font-bold text-navy-900">
                      Hồ sơ KYC #{detail.id} — {detail.fullNameOnId}
                    </h2>
                    <RoleBadge role={detail.userRole} />
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500">
                    {detail.userEmail} · {detail.userPhone} · Mã xác thực ngày:{' '}
                    <strong className="font-money text-navy-900">
                      {detail.dailyVerificationCode}
                    </strong>
                  </p>
                </div>
                <KycStatusBadge status={detail.status} />
              </div>

              {/* 2-Column Comparison: CCCD vs Bank Account */}
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm space-y-1.5">
                  <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                    Thông tin định danh (CCCD)
                  </p>
                  <p>
                    Họ tên: <strong className="text-navy-900">{detail.fullNameOnId}</strong>
                  </p>
                  <p>
                    Số CCCD: <span className="font-money font-semibold">{detail.cccdMasked}</span>
                  </p>
                </div>

                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm space-y-1.5">
                  <div className="flex items-center justify-between">
                    <p className="text-xs font-bold tracking-wider text-slate-500 uppercase">
                      {detail.kycType === 'ORGANIZATION'
                        ? 'Thông tin Tổ chức thiện nguyện'
                        : 'Thông tin ngân hàng (Tham khảo)'}
                    </p>
                    {detail.bankHolderMatchesIdName === true && (
                      <span className="rounded-full bg-brand-100 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                        Khớp tên CCCD ✓
                      </span>
                    )}
                  </div>
                  {detail.kycType === 'ORGANIZATION' ? (
                    <>
                      <p>
                        Tổ chức: <strong className="text-navy-900">{detail.orgName}</strong>
                      </p>
                      <p>
                        Giấy phép:{' '}
                        <span className="font-money font-semibold">{detail.orgLicenseNumber}</span>
                      </p>
                      {detail.orgDocumentSignedUrl && (
                        <a
                          href={detail.orgDocumentSignedUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-block text-xs font-semibold text-brand-700 underline"
                        >
                          Mở Giấy phép / Giấy giới thiệu tổ chức (Signed URL 10 phút) →
                        </a>
                      )}
                    </>
                  ) : detail.bankAccountNumber ? (
                    <>
                      <p>
                        Chủ TK: <strong className="text-navy-900">{detail.bankAccountHolder}</strong>
                      </p>
                      <p>
                        {detail.bankName} —{' '}
                        <span className="font-money font-semibold">{detail.bankAccountNumber}</span>
                      </p>
                    </>
                  ) : (
                    <p className="text-xs text-slate-500">
                      Không cung cấp STK (mô hình kết nối trực tiếp không cầm tiền trung gian).
                    </p>
                  )}
                </div>
              </div>

              {/* 3 Private Storage Images via 10-minute Signed URLs */}
              <div className="space-y-2.5">
                <div className="flex items-center justify-between text-xs text-slate-500">
                  <span className="font-semibold text-navy-900">
                    Ảnh giấy tờ bảo mật (Bấm vào ảnh để phóng to)
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" />
                    Signed URL tạm thời ({Math.round(detail.signedUrlExpiresInSeconds / 60)} phút)
                  </span>
                </div>

                <div className="grid gap-3 sm:grid-cols-3">
                  {[
                    { title: 'CCCD Mặt trước', url: detail.idFrontSignedUrl },
                    { title: 'CCCD Mặt sau', url: detail.idBackSignedUrl },
                    { title: `Selfie + Mã ${detail.dailyVerificationCode}`, url: detail.selfieSignedUrl },
                  ].map((img) => (
                    <button
                      key={img.title}
                      type="button"
                      onClick={() => setZoomImage(img)}
                      className="group relative overflow-hidden rounded-xl border border-slate-200 bg-slate-100 text-left cursor-pointer"
                    >
                      <img
                        src={img.url}
                        alt={img.title}
                        className="h-40 w-full object-cover transition-transform group-hover:scale-105"
                      />
                      <div className="flex items-center justify-between bg-surface px-3 py-2 text-xs font-semibold text-navy-900">
                        <span className="truncate">{img.title}</span>
                        <Eye className="h-3.5 w-3.5 shrink-0 text-brand-600" />
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {/* Review Controls (only when PENDING) */}
              {detail.status === 'PENDING' ? (
                <div className="space-y-4 border-t border-slate-100 pt-5">
                  <div className="space-y-2 rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm">
                    <p className="text-xs font-bold tracking-wider text-slate-600 uppercase">
                      Checklist đối chiếu bắt buộc (khi Duyệt)
                    </p>
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checkClearId}
                        onChange={(e) => setCheckClearId(e.target.checked)}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>Ảnh CCCD 2 mặt rõ nét, không cắt ghép hay chỉnh sửa.</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checkBankMatch}
                        onChange={(e) => setCheckBankMatch(e.target.checked)}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>Họ tên trên CCCD trùng khớp tên chủ tài khoản ngân hàng.</span>
                    </label>
                    <label className="flex cursor-pointer items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={checkSelfieCode}
                        onChange={(e) => setCheckSelfieCode(e.target.checked)}
                        className="h-4 w-4 accent-brand-600"
                      />
                      <span>
                        Ảnh chân dung khớp khuôn mặt trên CCCD và có mã{' '}
                        <strong className="font-money">{detail.dailyVerificationCode}</strong>.
                      </span>
                    </label>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-sm font-medium text-navy-900">
                      Lý do từ chối (bắt buộc nhập nếu chọn Từ chối)
                    </label>
                    <textarea
                      rows={2}
                      value={rejectionReason}
                      onChange={(e) => setRejectionReason(e.target.value)}
                      placeholder="Ví dụ: Ảnh CCCD mặt trước bị chói sáng, chưa thấy rõ số CCCD..."
                      className="w-full rounded-xl border border-slate-300 bg-white p-3 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
                    />
                  </div>

                  <div className="flex flex-wrap gap-3">
                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleReview('APPROVED')}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-semibold text-white hover:bg-brand-700 disabled:opacity-60 cursor-pointer"
                    >
                      {submitting ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="h-4 w-4" />
                      )}
                      Duyệt KYC (APPROVED)
                    </button>

                    <button
                      type="button"
                      disabled={submitting}
                      onClick={() => void handleReview('REJECTED')}
                      className="inline-flex h-11 flex-1 items-center justify-center gap-2 rounded-xl border border-red-300 bg-red-50 px-5 text-sm font-semibold text-red-700 hover:bg-red-100 disabled:opacity-60 cursor-pointer"
                    >
                      <XCircle className="h-4 w-4" />
                      Từ chối KYC (REJECTED)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700">
                  <p>
                    Hồ sơ này đã được xử lý với kết quả <strong>{detail.status}</strong>.
                  </p>
                  {detail.rejectionReason && (
                    <p className="mt-1 text-red-700">
                      <strong>Lý do từ chối:</strong> {detail.rejectionReason}
                    </p>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Image Zoom Lightbox Modal */}
      {zoomImage && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-navy-950/80 p-4"
          onClick={() => setZoomImage(null)}
        >
          <div
            className="relative max-h-[90vh] max-w-4xl overflow-hidden rounded-2xl bg-surface shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-slate-200 px-4 py-3">
              <p className="text-sm font-bold text-navy-900">{zoomImage.title}</p>
              <button
                type="button"
                onClick={() => setZoomImage(null)}
                className="rounded-lg p-1 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <img
              src={zoomImage.url}
              alt={zoomImage.title}
              className="max-h-[80vh] w-auto object-contain"
            />
          </div>
        </div>
      )}
    </div>
  )
}
