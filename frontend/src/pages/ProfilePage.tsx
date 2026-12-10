import {
  AlertTriangle,
  ArrowRight,
  CheckCircle2,
  Clock,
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

const MAX_UNVERIFIED_DONATION = 10_000_000

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ'
}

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

  const donationUsedPct = Math.min(
    100,
    Math.round((user.unverifiedDonatedTotal / MAX_UNVERIFIED_DONATION) * 100)
  )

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

      {/* KYC Status Center */}
      <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-navy-900">Trạng thái Xác minh Danh tính (KYC)</h2>
              <p className="text-xs text-slate-500">
                Áp dụng chung cho cả Người cần giúp đỡ và Mạnh thường quân
              </p>
            </div>
          </div>
          <KycStatusBadge status={user.kycStatus} />
        </div>

        {/* Status-specific guidance */}
        {user.kycStatus === 'UNVERIFIED' && (
          <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 text-sm text-slate-700 space-y-3">
            <p>
              Tài khoản của bạn hiện <strong>chưa xác minh danh tính</strong>.
              {user.role === 'RECIPIENT'
                ? ' Bạn bắt buộc hoàn tất KYC và được kiểm duyệt viên phê duyệt để mở khóa tính năng tạo hồ sơ kêu gọi.'
                : ' Bạn có thể đóng góp ngay tối đa 10.000.000 đ; để đóng góp không giới hạn, hãy hoàn tất KYC.'}
            </p>
            <Link
              to="/kyc"
              className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-brand-700"
            >
              Xác minh KYC ngay
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        )}

        {user.kycStatus === 'PENDING' && (
          <div className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900">
            <Clock className="mt-0.5 h-5 w-5 shrink-0 text-amber-600" />
            <div>
              <p className="font-semibold">Hồ sơ KYC đang chờ kiểm duyệt viên đối chiếu</p>
              <p className="mt-1 text-amber-800">
                Ảnh CCCD của bạn được lưu trong kho riêng tư bảo mật. Hệ thống sẽ tự mở khóa quyền
                hạn ngay khi Admin xác nhận khớp thông tin chủ tài khoản ngân hàng.
              </p>
            </div>
          </div>
        )}

        {user.kycStatus === 'APPROVED' && (
          <div className="flex items-start gap-3 rounded-xl border border-brand-200 bg-brand-50 p-4 text-sm text-brand-900">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-brand-600" />
            <div>
              <p className="font-semibold">Danh tính của bạn đã được xác minh thành công</p>
              <p className="mt-1 text-brand-800">
                {user.role === 'RECIPIENT'
                  ? 'Bạn đã được mở khóa quyền tạo hồ sơ kêu gọi hỗ trợ trả nợ / hoàn cảnh khó khăn.'
                  : 'Bạn có thể đóng góp không giới hạn hạn mức với huy hiệu xác minh minh bạch.'}
              </p>
            </div>
          </div>
        )}

        {user.kycStatus === 'REJECTED' && (
          <div className="space-y-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-900">
            <div className="flex items-start gap-2.5">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-red-600" />
              <div>
                <p className="font-semibold">Hồ sơ KYC trước đó chưa đạt yêu cầu</p>
                <p className="mt-1 text-red-800">
                  <strong>Lý do từ chối:</strong>{' '}
                  {user.kycRejectionReason ||
                    'Ảnh giấy tờ chưa rõ nét hoặc tên chủ tài khoản ngân hàng chưa trùng khớp CCCD.'}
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

      {/* Role-specific Permission / Limit Card */}
      {user.role === 'RECIPIENT' && (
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
                <h3 className="text-base font-bold text-navy-900">Quyền tạo hồ sơ kêu gọi hỗ trợ</h3>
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
                Tạo hồ sơ mới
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

      {user.role === 'DONOR' && (
        <section className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-base font-bold text-navy-900">
              Hạn mức đóng góp chưa cần KYC (Quy tắc KYC-02)
            </h3>
            <span className="font-money text-sm font-semibold text-navy-900">
              {formatVnd(user.unverifiedDonatedTotal)} / {formatVnd(MAX_UNVERIFIED_DONATION)}
            </span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-brand-600 transition-all"
              style={{ width: `${donationUsedPct}%` }}
            />
          </div>
          <p className="text-xs text-slate-600">
            {user.kycStatus === 'APPROVED'
              ? 'Tài khoản đã xác minh KYC — không bị giới hạn mức đóng góp.'
              : 'Khi tổng mức đóng góp vượt 10.000.000 đ, hệ thống sẽ tự động điều hướng bạn sang màn hình KYC dùng chung.'}
          </p>
        </section>
      )}
    </div>
  )
}
