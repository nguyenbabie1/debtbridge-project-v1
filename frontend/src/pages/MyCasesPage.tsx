import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  ExternalLink,
  FilePlus2,
  FileText,
  FolderOpen,
  MapPin,
  Pencil,
  Upload,
  X,
} from 'lucide-react'
import { useCallback, useEffect, useState, type FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { api, extractApiError } from '../lib/api'
import {
  CASE_CATEGORY_LABELS,
  CASE_STATUS_META,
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

export function MyCasesPage() {
  const [cases, setCases] = useState<CaseResponse[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  // Edit modal state
  const [editingCase, setEditingCase] = useState<CaseResponse | null>(null)
  const [editTitle, setEditTitle] = useState('')
  const [editStory, setEditStory] = useState('')
  const [editProvince, setEditProvince] = useState('')
  const [editAmount, setEditAmount] = useState('')
  const [editDeadline, setEditDeadline] = useState('')
  const [editCategory, setEditCategory] = useState<CaseCategory>('MEDICAL_DEBT')
  const [editCaseType, setEditCaseType] = useState<CaseType>('DEBT_REPAYMENT')
  const [extraDocType, setExtraDocType] = useState<DocumentType>('OTHER')
  const [extraFiles, setExtraFiles] = useState<File[]>([])
  const [saving, setSaving] = useState(false)
  const [editError, setEditError] = useState<string | null>(null)

  const fetchMyCases = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await api.get<CaseResponse[]>('/cases/my')
      setCases(res.data)
    } catch (err) {
      setError(extractApiError(err).message)
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void fetchMyCases()
  }, [fetchMyCases])

  const openEditModal = (item: CaseResponse) => {
    setEditingCase(item)
    setEditTitle(item.title)
    setEditStory(item.story)
    setEditProvince(item.provinceDistrict)
    setEditAmount(String(item.targetAmount))
    setEditDeadline(item.deadlineAt.slice(0, 10))
    setEditCategory(item.category)
    setEditCaseType(item.caseType)
    setExtraFiles([])
    setEditError(null)
  }

  const handleSaveEdit = async (e: FormEvent) => {
    e.preventDefault()
    if (!editingCase) return
    setSaving(true)
    setEditError(null)
    try {
      const parsedAmount = Number(editAmount.replace(/[^\d]/g, '')) || 0
      const deadlineIso = new Date(`${editDeadline}T23:59:59+07:00`).toISOString()

      await api.put<CaseResponse>(`/cases/${editingCase.id}`, {
        caseType: editCaseType,
        category: editCategory,
        title: editTitle.trim(),
        story: editStory.trim(),
        provinceDistrict: editProvince.trim(),
        targetAmount: parsedAmount,
        deadlineAt: deadlineIso,
      })

      if (extraFiles.length > 0) {
        const formData = new FormData()
        formData.append('docType', extraDocType)
        extraFiles.forEach((f) => formData.append('files', f))
        await api.post(`/cases/${editingCase.id}/documents`, formData, {
          headers: { 'Content-Type': 'multipart/form-data' },
          timeout: 30000,
        })
      }

      setEditingCase(null)
      await fetchMyCases()
    } catch (err) {
      setEditError(extractApiError(err).message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-surface p-6 shadow-sm">
        <div className="flex items-start gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <FolderOpen className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-navy-900 sm:text-2xl">Quản lý hồ sơ đã đăng</h1>
            <p className="mt-1 text-sm text-slate-600">
              Theo dõi tiến độ thẩm định, bổ sung chứng từ khi Admin yêu cầu và xem tiến độ hỗ trợ.
            </p>
          </div>
        </div>
        <Link
          to="/requests/new"
          className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          <FilePlus2 className="h-4 w-4" />
          Tạo hồ sơ mới
        </Link>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2].map((n) => (
            <div
              key={n}
              className="h-40 animate-pulse rounded-2xl border border-slate-200 bg-surface p-6"
            />
          ))}
        </div>
      ) : cases.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-300 bg-surface p-10 text-center">
          <FolderOpen className="mx-auto h-10 w-10 text-slate-400" />
          <h2 className="mt-3 text-base font-bold text-navy-900">Bạn chưa có hồ sơ hỗ trợ nào</h2>
          <p className="mt-1 text-sm text-slate-600">
            Hoàn tất xác minh KYC và tạo hồ sơ đầu tiên để kết nối với cộng đồng hỗ trợ minh bạch.
          </p>
          <Link
            to="/requests/new"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            <FilePlus2 className="h-4 w-4" />
            Tạo hồ sơ hỗ trợ
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((item) => {
            const meta = CASE_STATUS_META[item.status]
            const canEdit = item.status === 'PENDING_REVIEW' || item.status === 'NEED_INFO'
            return (
              <article
                key={item.id}
                className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-sm transition-shadow hover:shadow-md sm:p-6"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-semibold text-slate-500">
                        #{item.id}
                      </span>
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${meta.badgeClass}`}
                      >
                        {meta.label}
                      </span>
                      <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-700">
                        {CASE_TYPE_LABELS[item.caseType]}
                      </span>
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-medium text-brand-700">
                        {CASE_CATEGORY_LABELS[item.category]}
                      </span>
                    </div>
                    <h2 className="text-lg font-bold text-navy-900">{item.title}</h2>
                  </div>

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => openEditModal(item)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-brand-200 bg-brand-50 px-3 py-2 text-xs font-semibold text-brand-700 hover:bg-brand-100 cursor-pointer"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                      {item.status === 'NEED_INFO' ? 'Bổ sung & gửi lại' : 'Chỉnh sửa hồ sơ'}
                    </button>
                  )}
                </div>

                {/* Admin Review Note */}
                {item.latestReviewNote && (
                  <div className="mt-3 rounded-xl border border-orange-200 bg-orange-50 p-3.5 text-xs text-orange-950">
                    <p className="font-semibold">Phản hồi từ Quản trị viên:</p>
                    <p className="mt-0.5 leading-relaxed">{item.latestReviewNote}</p>
                  </div>
                )}

                {/* Risk Flags Warning */}
                {item.riskFlags.length > 0 && (
                  <div className="mt-3 flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-700" />
                    <div>
                      <p className="font-semibold">
                        Hệ thống gắn cờ cần lưu ý (Điểm rủi ro: {item.riskScore ?? 0}):
                      </p>
                      <ul className="mt-1 list-disc space-y-0.5 pl-4">
                        {item.riskFlags.map((flag, idx) => (
                          <li key={idx}>{flag}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                )}

                <p className="mt-3 line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {item.story}
                </p>

                {/* Progress & Amount */}
                <div className="mt-4 rounded-xl border border-slate-100 bg-slate-50 p-3.5">
                  <div className="flex flex-wrap items-baseline justify-between gap-2 text-sm">
                    <div>
                      <span className="text-xs text-slate-500">Đã xác nhận hỗ trợ: </span>
                      <span className="font-mono font-bold text-brand-700">
                        {formatVnd(item.currentAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-xs text-slate-500">Mục tiêu: </span>
                      <span className="font-mono font-bold text-navy-900">
                        {formatVnd(item.targetAmount)}
                      </span>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-200">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all"
                      style={{ width: `${item.progressPercent}%` }}
                    />
                  </div>
                </div>

                {/* Metadata & Documents */}
                <div className="mt-4 flex flex-wrap items-center gap-4 text-xs text-slate-500">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3.5 w-3.5" />
                    {item.provinceDistrict}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Calendar className="h-3.5 w-3.5" />
                    Hạn hỗ trợ: {new Date(item.deadlineAt).toLocaleDateString('vi-VN')}
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <FileText className="h-3.5 w-3.5" />
                    {item.documents.length} tệp chứng từ
                  </span>
                </div>

                {item.documents.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {item.documents.map((doc) => (
                      <a
                        key={doc.id}
                        href={doc.downloadUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-navy-900 hover:border-brand-300 hover:text-brand-700"
                      >
                        <FileText className="h-3.5 w-3.5 text-brand-600" />
                        <span className="max-w-[180px] truncate">{doc.fileName}</span>
                        <span className="text-slate-400">({formatFileSize(doc.fileSizeBytes)})</span>
                        <ExternalLink className="h-3 w-3 text-slate-400" />
                      </a>
                    ))}
                  </div>
                )}
              </article>
            )
          })}
        </div>
      )}

      {/* Edit / Supplement Modal */}
      {editingCase && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-xs">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-slate-200 bg-surface p-6 shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 pb-3">
              <div>
                <h2 className="text-lg font-bold text-navy-900">
                  Cập nhật hồ sơ #{editingCase.id}
                </h2>
                <p className="text-xs text-slate-500">
                  Sau khi lưu, hồ sơ sẽ tự động chuyển về trạng thái Chờ thẩm định.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEditingCase(null)}
                aria-label="Đóng"
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form onSubmit={handleSaveEdit} className="mt-4 space-y-4">
              {editError && (
                <div className="rounded-xl border border-red-200 bg-red-50 p-3 text-xs text-red-700">
                  {editError}
                </div>
              )}

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Tiêu đề</label>
                <input
                  type="text"
                  required
                  minLength={10}
                  maxLength={180}
                  value={editTitle}
                  onChange={(e) => setEditTitle(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy-900">
                    Mức tiền cần hỗ trợ (VNĐ)
                  </label>
                  <input
                    type="text"
                    inputMode="numeric"
                    required
                    value={editAmount}
                    onChange={(e) => setEditAmount(e.target.value.replace(/[^\d]/g, ''))}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 font-mono text-sm"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-semibold text-navy-900">
                    Hạn hỗ trợ
                  </label>
                  <input
                    type="date"
                    required
                    value={editDeadline}
                    onChange={(e) => setEditDeadline(e.target.value)}
                    className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">Khu vực</label>
                <input
                  type="text"
                  required
                  value={editProvince}
                  onChange={(e) => setEditProvince(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-semibold text-navy-900">
                  Nội dung chi tiết
                </label>
                <textarea
                  rows={5}
                  required
                  minLength={30}
                  value={editStory}
                  onChange={(e) => setEditStory(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 px-3 py-2 text-sm"
                />
              </div>

              <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-navy-900">
                    Tải bổ sung chứng từ (tùy chọn)
                  </span>
                  <select
                    value={extraDocType}
                    onChange={(e) => setExtraDocType(e.target.value as DocumentType)}
                    className="rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs"
                  >
                    {(Object.keys(DOCUMENT_TYPE_LABELS) as DocumentType[]).map((dt) => (
                      <option key={dt} value={dt}>
                        {DOCUMENT_TYPE_LABELS[dt]}
                      </option>
                    ))}
                  </select>
                </div>
                <label className="mt-2 flex cursor-pointer items-center justify-center gap-2 rounded-lg border border-dashed border-slate-300 bg-white px-3 py-3 text-xs font-medium text-brand-700 hover:border-brand-500">
                  <Upload className="h-4 w-4" />
                  <span>
                    {extraFiles.length > 0
                      ? `Đã chọn ${extraFiles.length} tệp mới`
                      : 'Chọn thêm ảnh hoặc PDF (tối đa 10MB/tệp)'}
                  </span>
                  <input
                    type="file"
                    multiple
                    accept=".jpg,.jpeg,.png,.webp,.pdf"
                    onChange={(e) => {
                      const picked = Array.from(e.target.files ?? [])
                      const valid: File[] = []
                      const errs: string[] = []
                      for (const f of picked) {
                        if (!ALLOWED_MIME_TYPES.includes(f.type)) {
                          errs.push(`"${f.name}" không đúng định dạng JPG/PNG/WEBP/PDF.`)
                          continue
                        }
                        if (f.size > MAX_FILE_SIZE) {
                          errs.push(`"${f.name}" vượt quá 10MB.`)
                          continue
                        }
                        if (valid.length >= 10) {
                          errs.push('Tối đa 10 tệp chứng từ cho mỗi lần tải.')
                          break
                        }
                        valid.push(f)
                      }
                      setExtraFiles(valid)
                      setEditError(errs.length > 0 ? errs.join(' ') : null)
                    }}
                    className="hidden"
                  />
                </label>
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setEditingCase(null)}
                  className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700 disabled:bg-slate-300 cursor-pointer"
                >
                  {saving ? 'Đang lưu...' : 'Lưu & gửi thẩm định lại'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
