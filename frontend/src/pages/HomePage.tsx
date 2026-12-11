import { ArrowRight, CheckCircle2, FileCheck2, Handshake, ShieldCheck, UserCheck } from 'lucide-react'
import { Link } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'

const SAMPLE_CASES = [
  {
    id: 1,
    category: 'Hoàn cảnh khó khăn',
    badge: 'Đã xác minh KYC',
    title: 'Hỗ trợ chi phí phẫu thuật tim cho anh Nguyễn Văn A',
    location: 'Quận 7, TP.HCM',
    raised: 40_000_000,
    target: 50_000_000,
    daysLeft: 5,
  },
  {
    id: 2,
    category: 'Trả nợ hợp pháp',
    badge: 'Đã xác minh KYC',
    title: 'Chung tay giảm áp lực khoản vay nông nghiệp sau bão lũ',
    location: 'Hòa Vang, Đà Nẵng',
    raised: 24_500_000,
    target: 60_000_000,
    daysLeft: 12,
  },
  {
    id: 3,
    category: 'Tổ chức bảo lãnh',
    badge: 'Tổ chức đã xác minh',
    title: 'Hỗ trợ học phí học kỳ cuối ngành Điều dưỡng',
    location: 'Cầu Giấy, Hà Nội',
    raised: 12_000_000,
    target: 15_000_000,
    daysLeft: 8,
  },
]

function formatVnd(amount: number): string {
  return new Intl.NumberFormat('vi-VN').format(amount) + ' đ'
}

export function HomePage() {
  const { isAuthenticated, user } = useAuth()

  return (
    <div className="space-y-8">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-slate-200 bg-navy-900 px-6 py-10 text-white shadow-sm sm:px-10 sm:py-12">
        <div className="relative z-10 max-w-2xl space-y-4">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-brand-500/40 bg-brand-600/20 px-3 py-1 text-xs font-semibold text-brand-200">
            <ShieldCheck className="h-3.5 w-3.5" />
            Mô hình 4 trụ cột · Không cầm tiền trung gian · Không áp hạn mức
          </span>
          <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">
            Xác minh — Xác nhận — Liên hệ — Minh bạch
          </h1>
          <p className="text-sm leading-relaxed text-slate-300 sm:text-base">
            DebtBridge thẩm định danh tính &amp; chứng từ gốc, kết nối trực tiếp Người giúp đỡ với
            Người cần giúp đỡ hoặc Tổ chức thiện nguyện để gặp trực tiếp làm giấy tờ hay đóng thẳng
            cho bệnh viện, trường học, ngân hàng — rồi công khai biên bản/biên lai minh bạch.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            {!isAuthenticated ? (
              <>
                <Link
                  to="/register"
                  className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-500"
                >
                  Tham gia cộng đồng
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  to="/login"
                  className="inline-flex items-center gap-2 rounded-xl border border-slate-600 bg-navy-800 px-5 py-3 text-sm font-semibold text-slate-100 transition-colors hover:bg-navy-700"
                >
                  Đăng nhập tài khoản
                </Link>
              </>
            ) : (
              <Link
                to={user?.role === 'ADMIN' ? '/admin' : '/profile'}
                className="inline-flex items-center gap-2 rounded-xl bg-brand-600 px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-500"
              >
                {user?.role === 'ADMIN' ? 'Vào Cổng Kiểm duyệt' : 'Xem Hồ sơ & Trạng thái KYC'}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </div>
      </section>

      {/* 4 Pillars */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <UserCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-navy-900">1. Xác minh (KYC)</h2>
          <p className="mt-1 text-sm text-slate-600">
            Xác thực CCCD + ảnh chân dung với cá nhân và giấy phép/giấy giới thiệu với Tổ chức thiện
            nguyện trước khi đăng hồ sơ.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-navy-900">2. Xác nhận hồ sơ</h2>
          <p className="mt-1 text-sm text-slate-600">
            Kiểm duyệt viên thẩm định mức tiền, lý do nợ/hoàn cảnh và chứng từ gốc, lọc gian lận
            trước khi công khai.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <Handshake className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-navy-900">3. Liên hệ trực tiếp</h2>
          <p className="mt-1 text-sm text-slate-600">
            Không cầm tiền, không hạn mức. Admin xác nhận chống spam rồi mở thông tin kết nối gặp
            trực tiếp hoặc đóng thẳng tổ chức.
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs">
          <div className="mb-3 inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
            <FileCheck2 className="h-5 w-5" />
          </div>
          <h2 className="text-base font-semibold text-navy-900">4. Minh bạch biên bản</h2>
          <p className="mt-1 text-sm text-slate-600">
            Tải ảnh biên bản ký tay / biên lai chuyển thẳng; Admin đối chiếu để cộng tiến độ công
            khai cho cộng đồng.
          </p>
        </div>
      </section>

      {/* Preview Discovery Grid (Mock UI ready for F05 API) */}
      <section className="space-y-4">
        <div>
          <h2 className="text-xl font-bold text-navy-900">Hồ sơ đã xác nhận tiêu biểu</h2>
          <p className="text-sm text-slate-600">
            Dữ liệu mẫu minh họa giao diện — sẽ kết nối API khám phá hồ sơ ở Task F05.
          </p>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {SAMPLE_CASES.map((item) => {
            const pct = Math.min(100, Math.round((item.raised / item.target) * 100))
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-surface p-5 shadow-xs transition-shadow hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1 rounded-full border border-brand-200 bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-800">
                      <CheckCircle2 className="h-3.5 w-3.5" />
                      {item.badge}
                    </span>
                    <span className="text-xs font-medium text-slate-500">{item.category}</span>
                  </div>

                  <h3 className="text-base font-semibold leading-snug text-navy-900">
                    {item.title}
                  </h3>
                  <p className="text-xs text-slate-500">Khu vực: {item.location}</p>
                </div>

                <div className="mt-5 space-y-2.5">
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-brand-600 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                  <div className="flex items-baseline justify-between text-xs">
                    <span className="font-money font-semibold text-navy-900">
                      {formatVnd(item.raised)}
                    </span>
                    <span className="font-money text-slate-500">
                      / {formatVnd(item.target)} ({pct}%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                    <span>Còn {item.daysLeft} ngày</span>
                    <span className="font-semibold text-brand-700">Liên hệ hỗ trợ →</span>
                  </div>
                </div>
              </article>
            )
          })}
        </div>
      </section>
    </div>
  )
}
