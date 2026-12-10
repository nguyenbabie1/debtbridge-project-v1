import { FilePlus2, LayoutDashboard, Lock, ShieldCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { KycStatusBadge } from '../components/KycStatusBadge'
import { useAuth } from '../contexts/AuthContext'

export function KycPlaceholderPage() {
  const { user } = useAuth()
  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h1 className="text-xl font-bold text-navy-900">Xác minh Danh tính (KYC) Dùng chung</h1>
        </div>
        {user && <KycStatusBadge status={user.kycStatus} />}
      </div>
      <p className="text-sm text-slate-600">
        Màn hình nộp 3 ảnh CCCD (mặt trước, mặt sau, ảnh selfie cầm CCCD kèm mã ngày ngẫu nhiên) và
        tài khoản ngân hàng sẽ được kích hoạt đầy đủ ở <strong>Task T05–T06 (F02)</strong>.
      </p>
      <Link
        to="/profile"
        className="inline-flex rounded-xl border border-slate-200 bg-slate-50 px-4 py-2 text-sm font-semibold text-navy-900 hover:bg-slate-100"
      >
        ← Quay lại Hồ sơ cá nhân
      </Link>
    </div>
  )
}

export function CreateRequestPlaceholderPage() {
  const { user } = useAuth()

  if (user && user.kycStatus !== 'APPROVED') {
    return (
      <div className="mx-auto max-w-xl rounded-2xl border border-slate-200 bg-surface p-8 text-center shadow-xs space-y-4">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
          <Lock className="h-7 w-7" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Tính năng Tạo hồ sơ đang bị khóa</h1>
        <p className="text-sm leading-relaxed text-slate-600">
          Theo quy tắc chống gian lận <strong>KYC-01</strong>, bạn cần hoàn tất Xác minh Danh tính
          và được Kiểm duyệt viên phê duyệt trước khi tạo hồ sơ kêu gọi hỗ trợ.
        </p>
        <div className="flex justify-center">
          <KycStatusBadge status={user.kycStatus} />
        </div>
        <div className="pt-2">
          <Link
            to="/kyc"
            className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white hover:bg-brand-700"
          >
            Đi đến trang Xác minh KYC
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
          <FilePlus2 className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Tạo hồ sơ hỗ trợ trả nợ / hoàn cảnh</h1>
      </div>
      <p className="text-sm text-slate-600">
        Tài khoản của bạn đã mở khóa tạo hồ sơ. Form tạo hồ sơ & tải chứng từ sẽ được hoàn thiện ở{' '}
        <strong>Task T07 (F03)</strong>.
      </p>
    </div>
  )
}

export function AdminPlaceholderPage() {
  return (
    <div className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-xs space-y-3">
      <div className="flex items-center gap-2.5">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-navy-900 text-brand-200">
          <LayoutDashboard className="h-5 w-5" />
        </div>
        <h1 className="text-xl font-bold text-navy-900">Cổng Kiểm duyệt Admin</h1>
      </div>
      <p className="text-sm text-slate-600">
        Bạn đang truy cập bằng quyền <strong>ADMIN</strong>. Hàng đợi duyệt KYC, thẩm định hồ sơ và
        tra cứu <code>audit_logs</code> sẽ được tích hợp ở các Task F02, F04 và F08.
      </p>
    </div>
  )
}
