import {
  AlertCircle,
  Building2,
  Eye,
  EyeOff,
  HandHeart,
  HeartHandshake,
  Loader2,
  UserPlus,
} from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getDefaultRouteForRole, useAuth } from '../contexts/AuthContext'
import { extractApiError } from '../lib/api'

export function RegisterPage() {
  const { register } = useAuth()
  const navigate = useNavigate()

  const [role, setRole] = useState<'DONOR' | 'RECIPIENT' | 'CHARITY_ORG'>('DONOR')
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [phone, setPhone] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [fieldErrors, setFieldErrors] = useState<Record<string, string>>({})

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)
    setFieldErrors({})
    setSubmitting(true)

    try {
      const profile = await register({
        fullName: fullName.trim(),
        email: email.trim(),
        phone: phone.trim(),
        password,
        role,
      })
      navigate(getDefaultRouteForRole(profile.role), { replace: true })
    } catch (err) {
      const parsed = extractApiError(err)
      setErrorMessage(parsed.message)
      setFieldErrors(parsed.fieldErrors)
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl py-4">
      <div className="rounded-2xl border border-slate-200 bg-surface p-6 shadow-sm sm:p-8">
        <div className="mb-6 text-center">
          <h1 className="text-2xl font-bold text-navy-900">Tạo tài khoản DebtBridge</h1>
          <p className="mt-1 text-sm text-slate-600">
            Chọn đúng vai trò theo mô hình 4 trụ cột: Xác minh – Xác nhận – Liên hệ – Minh bạch.
          </p>
        </div>

        {errorMessage && (
          <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 p-3.5 text-sm text-red-800">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-red-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          {/* 3 Public Role Selector Cards */}
          <div>
            <span className="mb-2 block text-sm font-medium text-navy-900">Vai trò của bạn</span>
            <div className="grid gap-3 sm:grid-cols-3">
              <button
                type="button"
                onClick={() => setRole('DONOR')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  role === 'DONOR'
                    ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-navy-900">
                  <HeartHandshake className="h-4 w-4 text-brand-600 shrink-0" />
                  <span className="text-sm">Người giúp đỡ</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Không cần KYC, không hạn mức. Gửi yêu cầu liên hệ trực tiếp hoặc đóng thẳng tổ
                  chức.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('RECIPIENT')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  role === 'RECIPIENT'
                    ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-navy-900">
                  <HandHeart className="h-4 w-4 text-brand-600 shrink-0" />
                  <span className="text-sm">Người cần giúp</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Bắt buộc xác minh KYC cá nhân (CCCD + ảnh chân dung) trước khi đăng hồ sơ.
                </p>
              </button>

              <button
                type="button"
                onClick={() => setRole('CHARITY_ORG')}
                className={`flex flex-col items-start rounded-xl border p-3.5 text-left transition-all cursor-pointer ${
                  role === 'CHARITY_ORG'
                    ? 'border-brand-600 bg-brand-50/70 ring-2 ring-brand-100'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="mb-1.5 flex items-center gap-1.5 font-semibold text-navy-900">
                  <Building2 className="h-4 w-4 text-brand-600 shrink-0" />
                  <span className="text-sm">Tổ chức thiện nguyện</span>
                </div>
                <p className="text-xs leading-relaxed text-slate-600">
                  Xác minh giấy phép tổ chức để đăng bảo lãnh hồ sơ và hỗ trợ cộng đồng.
                </p>
              </button>
            </div>
          </div>

          <div>
            <label htmlFor="reg-fullname" className="mb-1.5 block text-sm font-medium text-navy-900">
              {role === 'CHARITY_ORG' ? 'Họ tên người đại diện tổ chức' : 'Họ và tên'}
            </label>
            <input
              id="reg-fullname"
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              placeholder="Nguyễn Văn A"
              className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-navy-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
                fieldErrors.fullName ? 'border-red-500' : 'border-slate-300'
              }`}
            />
            {fieldErrors.fullName && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.fullName}</p>
            )}
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-email" className="mb-1.5 block text-sm font-medium text-navy-900">
                Email
              </label>
              <input
                id="reg-email"
                type="email"
                required
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ban@example.com"
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-navy-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
                  fieldErrors.email ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.email && (
                <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.email}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-phone" className="mb-1.5 block text-sm font-medium text-navy-900">
                Số điện thoại
              </label>
              <input
                id="reg-phone"
                type="tel"
                required
                autoComplete="tel"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="0912345678"
                className={`h-11 w-full rounded-xl border bg-white px-3.5 text-sm text-navy-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
                  fieldErrors.phone ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              {fieldErrors.phone && (
                <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.phone}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1.5 block text-sm font-medium text-navy-900">
              Mật khẩu (tối thiểu 8 ký tự)
            </label>
            <div className="relative">
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                required
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Nhập mật khẩu mạnh"
                className={`h-11 w-full rounded-xl border bg-white pr-11 pl-3.5 text-sm text-navy-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100 ${
                  fieldErrors.password ? 'border-red-500' : 'border-slate-300'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                className="absolute top-1/2 right-3 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {fieldErrors.password && (
              <p className="mt-1 text-xs font-medium text-red-600">{fieldErrors.password}</p>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="mt-2 flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-brand-600 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-60 cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                Đang khởi tạo tài khoản...
              </>
            ) : (
              <>
                <UserPlus className="h-4 w-4" />
                Đăng ký tài khoản
              </>
            )}
          </button>
        </form>

        <p className="mt-6 text-center text-sm text-slate-600">
          Đã có tài khoản?{' '}
          <Link to="/login" className="font-semibold text-brand-700 hover:underline">
            Đăng nhập ngay
          </Link>
        </p>
      </div>
    </div>
  )
}
