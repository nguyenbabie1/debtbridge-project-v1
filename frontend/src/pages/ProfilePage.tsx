import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
  Handshake,
  Lock,
  Mail,
  Phone,
  RefreshCw,
  ShieldCheck,
  Unlock,
} from 'lucide-react'
import { useState } from 'react'
import { Link } from 'react-router-dom'
import { KycStatusBadge } from '../components/KycStatusBadge'
import { RoleBadge } from '../components/RoleBadge'
import { useAuth } from '../contexts/AuthContext'

export function ProfilePage() {
  const { user, refreshProfile } = useAuth()
  const [refreshing, setRefreshing] = useState(false)

  if (!user) return null

  const handleRefresh = async () => {
    setRefreshing(true)
    try {
      await refreshProfile()
    } finally {
      setRefreshing(false)
    }
  }

  const requiresKyc = user.role === 'RECIPIENT' || user.role === 'CHARITY_ORG'

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      {/* Header Card */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-2xl font-bold text-navy-900">{user.fullName}</h1>
              <RoleBadge role={user.role} />
            </div>
            <div className="flex flex-wrap items-center gap-4 text-sm text-slate-600">
              <span className="inline-flex items-center gap-1.5">
                <Mail className="h-4 w-4 text-slate-400" />
                {user.email}
              </span>
              <span className="inline-flex items-center gap-1.5 font-money">
                <Phone className="h-4 w-4 text-slate-400" />
                {user.phone}
              </span>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={refreshing}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-100 cursor-pointer"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            Cập nhật trạng thái
          </button>
        </div>
      </section>

      {/* KYC Status Center for RECIPIENT & CHARITY_ORG */}
      {requiresKyc && (
        <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-2.5">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                <ShieldCheck className="h-5 w-5" />
              </div>
              <div>
                <h2 className="text-base font-bold text-navy-900">
                  {user.role === 'CHARITY_ORG'
                    ? 'Trạng thái Xác minh Tổ chức thiện nguyện (KYC)'
                    : 'Trạng thái Xác minh Danh tính Cá nhân (KYC)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Trụ cột 1 (XM-01): Bắt buộc đạt APPROVED trước khi đăng hồ sơ hỗ trợ
                </p>
              </div>
            </div>
            <KycStatusBadge status={user.kycStatus} />
          </div>

          {user.kycStatus === 'UNVERIFIED' && (
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-3">
              <p>
                Tài khoản của bạn hiện <strong>chưa xác minh</strong>.{' '}
                {user.role === 'CHARITY_ORG'
                  ? 'Hãy nộp giấy phép/giấy giới thiệu tổ chức cùng CCCD người đại diện để được gắn nhãn "Tổ chức đã xác minh" và mở khóa đăng hồ sơ bảo lãnh.'
                  : 'Bạn bắt buộc nộp CCCD 2 mặt + ảnh chân dung và được kiểm duyệt viên phê duyệt để mở khóa tạo hồ sơ kêu gọi.'}
              </p>
              <Link
                to="/kyc"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
              >
                {user.role === 'CHARITY_ORG' ? 'Xác minh Tổ chức ngay' : 'Xác minh KYC ngay'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}

          {user.kycStatus === 'PENDING' && (
            <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
              <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
              <div>
                <p className="font-semibold">Hồ sơ xác minh đang chờ kiểm duyệt viên đối chiếu</p>
                <p className="mt-1 text-amber-800">
                  Giấy tờ của bạn được lưu trong kho riêng tư bảo mật. Nút tạo hồ sơ sẽ tự động mở
                  khóa ngay khi Admin phê duyệt.
                </p>
              </div>
            </div>
          )}

          {user.kycStatus === 'APPROVED' && (
            <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
              <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
              <div>
                <p className="font-semibold">
                  {user.role === 'CHARITY_ORG'
                    ? 'Tổ chức của bạn đã được gắn nhãn "Tổ chức đã xác minh"'
                    : 'Danh tính của bạn đã được xác minh thành công'}
                </p>
                <p className="mt-1 text-brand-800">
                  Bạn đã được mở khóa quyền đăng hồ sơ hỗ trợ trả nợ / hoàn cảnh khó khăn.
                </p>
              </div>
            </div>
          )}

          {user.kycStatus === 'REJECTED' && (
            <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
                <div>
                  <p className="font-semibold">Hồ sơ xác minh trước đó chưa đạt yêu cầu</p>
                  <p className="mt-1 text-red-800">
                    <strong>Lý do từ chối:</strong>{' '}
                    {user.kycRejectionReason || 'Ảnh giấy tờ chưa rõ nét hoặc thông tin chưa khớp.'}
                  </p>
                </div>
              </div>
              <Link
                to="/kyc"
                className="inline-flex items-center gap-2 rounded-xl bg-red-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-red-700"
              >
                Nộp lại hồ sơ KYC
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          )}
        </section>
      )}

      {/* Case Creation Lock/Unlock Card for RECIPIENT & CHARITY_ORG */}
      {requiresKyc && (
        <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-start gap-3">
              <div
                className={`flex h-10 w-10 items-center justify-center rounded-xl ${
                  user.kycStatus === 'APPROVED'
                    ? 'bg-brand-50 text-brand-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {user.kycStatus === 'APPROVED' ? (
                  <Unlock className="h-5 w-5" />
                ) : (
                  <Lock className="h-5 w-5" />
                )}
              </div>
              <div>
                <h3 className="text-base font-bold text-navy-900">
                  {user.role === 'CHARITY_ORG'
                    ? 'Quyền đăng hồ sơ bảo lãnh hoàn cảnh'
                    : 'Quyền tạo hồ sơ kêu gọi hỗ trợ'}
                </h3>
                <p className="mt-0.5 text-sm text-slate-600">
                  {user.kycStatus === 'APPROVED'
                    ? 'Đã mở khóa — Bạn có thể tạo hồ sơ và tải lên chứng từ gốc.'
                    : 'Đang bị khóa — Chỉ mở khóa sau khi trạng thái KYC là Đã xác minh.'}
                </p>
              </div>
            </div>

            {user.kycStatus === 'APPROVED' ? (
              <Link
                to="/requests/new"
                className="rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
              >
                {user.role === 'CHARITY_ORG' ? 'Đăng hồ sơ bảo lãnh' : 'Tạo hồ sơ mới'}
              </Link>
            ) : (
              <span className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-100 px-4 py-2.5 text-sm font-semibold text-slate-500">
                <Lock className="h-4 w-4" />
                Bị khóa
              </span>
            )}
          </div>
        </section>
      )}

      {/* Donor Card (v2.0: No KYC required, No donation cap, Direct Connection) */}
      {user.role === 'DONOR' && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50/60 p-6 shadow-xs space-y-3">
          <div className="flex items-start gap-3">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-600 text-white">
              <Handshake className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-navy-900">
                Quyền hỗ trợ trực tiếp — Không giới hạn số tiền (Quy tắc LH-01)
              </h3>
              <p className="mt-1 text-sm text-slate-700">
                Với vai trò <strong>Người giúp đỡ</strong>, bạn <strong>không bắt buộc KYC</strong>{' '}
                và không cần nạp tiền vào ứng dụng. Bạn có thể gửi yêu cầu liên hệ hỗ trợ (gặp trực
                tiếp làm giấy tờ hoặc đóng thẳng cho bệnh viện, trường học, ngân hàng) cho mọi hồ sơ
                đã được Admin xác nhận.
              </p>
              <Link
                to="/"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-600 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-700"
              >
                Khám phá hồ sơ đã xác minh
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </div>
        </section>
      )}
    </div>
  )
}
