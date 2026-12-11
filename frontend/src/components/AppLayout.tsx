import {
  FilePlus2,
  FolderOpen,
  HeartHandshake,
  LayoutDashboard,
  LogOut,
  Menu,
  ShieldCheck,
  UserCircle2,
  X,
} from 'lucide-react'
import { useState, type ReactNode } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { KycStatusBadge } from './KycStatusBadge'
import { RoleBadge } from './RoleBadge'

interface NavItem {
  to: string
  label: string
  icon: typeof HeartHandshake
  end?: boolean
}

export function AppLayout({ children }: { children: ReactNode }) {
  const { user, isAuthenticated, logout } = useAuth()
  const navigate = useNavigate()
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)

  const navItems: NavItem[] = [
    { to: '/', label: 'Khám phá hồ sơ', icon: HeartHandshake, end: true },
  ]

  if (isAuthenticated && user) {
    if (user.role === 'RECIPIENT' || user.role === 'CHARITY_ORG') {
      navItems.push({
        to: '/requests/new',
        label: user.role === 'CHARITY_ORG' ? 'Đăng hồ sơ bảo lãnh' : 'Tạo hồ sơ hỗ trợ',
        icon: FilePlus2,
      })
      navItems.push({
        to: '/my-cases',
        label: 'Hồ sơ đã đăng',
        icon: FolderOpen,
      })
      navItems.push({
        to: '/kyc',
        label: user.role === 'CHARITY_ORG' ? 'Xác minh Tổ chức' : 'Xác minh KYC',
        icon: ShieldCheck,
      })
    }
    if (user.role === 'ADMIN') {
      navItems.push({ to: '/admin', label: 'Cổng Kiểm duyệt', icon: LayoutDashboard })
    }
    navItems.push({ to: '/profile', label: 'Hồ sơ cá nhân', icon: UserCircle2 })
  }

  const handleLogout = () => {
    logout()
    setMobileMenuOpen(false)
    navigate('/login', { replace: true })
  }

  const showSidebar = isAuthenticated && Boolean(user)

  return (
    <div className="flex min-h-screen flex-col bg-canvas text-navy-900">
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-slate-200 bg-surface/95 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-[1200px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Brand Logo */}
          <Link to="/" className="flex items-center gap-2.5 focus:outline-none">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <div className="leading-tight">
              <span className="block text-base font-bold tracking-tight text-navy-900">
                DebtBridge
              </span>
              <span className="hidden text-[11px] font-medium text-slate-500 sm:block">
                Xác minh · Xác nhận · Liên hệ · Minh bạch
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden items-center gap-1 md:flex">
            {navItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-brand-50 text-brand-700'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                  }`
                }
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right Auth / KYC Controls */}
          <div className="hidden items-center gap-3 md:flex">
            {isAuthenticated && user ? (
              <>
                {(user.role === 'RECIPIENT' || user.role === 'CHARITY_ORG') && (
                  <Link
                    to="/kyc"
                    title="Xem hoặc nộp hồ sơ xác minh danh tính KYC"
                    className="transition-opacity hover:opacity-85"
                  >
                    <KycStatusBadge status={user.kycStatus} compact />
                  </Link>
                )}
                <Link
                  to="/profile"
                  className="flex items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm font-medium text-navy-900 hover:border-brand-200 hover:bg-brand-50/40"
                >
                  <span className="max-w-[140px] truncate">{user.fullName}</span>
                </Link>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 transition-colors hover:border-red-200 hover:bg-red-50 hover:text-red-700 cursor-pointer"
                >
                  <LogOut className="h-4 w-4" />
                  <span>Đăng xuất</span>
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-4 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-100 hover:text-navy-900"
                >
                  Đăng nhập
                </Link>
                <Link
                  to="/register"
                  className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
                >
                  Đăng ký ngay
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((v) => !v)}
            aria-label="Mở menu điều hướng"
            className="inline-flex h-10 w-10 items-center justify-center rounded-lg border border-slate-200 text-slate-700 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Dropdown Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-200 bg-surface px-4 py-4 md:hidden">
            {isAuthenticated && user && (
              <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div>
                  <p className="text-sm font-semibold text-navy-900">{user.fullName}</p>
                  <p className="text-xs text-slate-500">{user.email}</p>
                </div>
                <div className="flex flex-wrap items-center gap-1.5">
                  <RoleBadge role={user.role} />
                  {(user.role === 'RECIPIENT' || user.role === 'CHARITY_ORG') && (
                    <KycStatusBadge status={user.kycStatus} compact />
                  )}
                </div>
              </div>
            )}

            <div className="flex flex-col gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `flex items-center gap-2 rounded-lg px-3 py-2.5 text-sm font-medium ${
                      isActive ? 'bg-brand-50 text-brand-700' : 'text-slate-700 hover:bg-slate-100'
                    }`
                  }
                >
                  <item.icon className="h-4 w-4" />
                  {item.label}
                </NavLink>
              ))}
            </div>

            <div className="mt-3 border-t border-slate-200 pt-3">
              {isAuthenticated ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="flex w-full items-center justify-center gap-2 rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-sm font-semibold text-red-700"
                >
                  <LogOut className="h-4 w-4" />
                  Đăng xuất an toàn
                </button>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg border border-slate-200 py-2.5 text-center text-sm font-semibold text-slate-700"
                  >
                    Đăng nhập
                  </Link>
                  <Link
                    to="/register"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-lg bg-brand-600 py-2.5 text-center text-sm font-semibold text-white"
                  >
                    Đăng ký
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content Area (with optional Admin Sidebar) */}
      <div className="mx-auto flex w-full max-w-[1200px] flex-1 gap-6 px-4 py-6 sm:px-6 lg:px-8">
        {showSidebar && user && (
          <aside className="hidden w-60 shrink-0 lg:block">
            <div
              className={`sticky top-22 rounded-2xl border p-4 shadow-sm ${
                user.role === 'ADMIN'
                  ? 'border-slate-200 bg-navy-900 text-slate-100'
                  : 'border-slate-200 bg-surface text-navy-900'
              }`}
            >
              <p
                className={`mb-1 text-xs font-semibold tracking-wider uppercase ${
                  user.role === 'ADMIN' ? 'text-brand-200' : 'text-brand-700'
                }`}
              >
                {user.role === 'ADMIN'
                  ? 'Quản trị hệ thống'
                  : user.role === 'CHARITY_ORG'
                    ? 'Không gian Tổ chức thiện nguyện'
                    : user.role === 'RECIPIENT'
                      ? 'Không gian Người cần giúp đỡ'
                      : 'Không gian Người giúp đỡ'}
              </p>
              <p
                className={`mb-4 truncate text-sm font-semibold ${
                  user.role === 'ADMIN' ? 'text-white' : 'text-navy-900'
                }`}
              >
                {user.fullName}
              </p>
              <nav className="flex flex-col gap-1 text-sm">
                {navItems.map((item) => (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.end}
                    className={({ isActive }) =>
                      `flex items-center gap-2 rounded-lg px-3 py-2 font-medium transition-colors ${
                        isActive
                          ? 'bg-brand-600 text-white'
                          : user.role === 'ADMIN'
                            ? 'text-slate-300 hover:bg-navy-800'
                            : 'text-slate-600 hover:bg-slate-100 hover:text-navy-900'
                      }`
                    }
                  >
                    <item.icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </NavLink>
                ))}
              </nav>
            </div>
          </aside>
        )}

        <main className="min-w-0 flex-1">{children}</main>
      </div>

      {/* Footer */}
      <footer className="border-t border-slate-200 bg-surface py-6">
        <div className="mx-auto flex max-w-[1200px] flex-col items-center justify-between gap-2 px-4 text-xs text-slate-500 sm:flex-row sm:px-6 lg:px-8">
          <p className="font-medium text-navy-900">
            DebtBridge — Nền tảng Cộng đồng Hỗ trợ Trả nợ & Hoàn cảnh Khó khăn
          </p>
          <p>Xác minh KYC 2 chiều · Lưu trữ bảo mật · Sao kê minh bạch 100%</p>
        </div>
      </footer>
    </div>
  )
}
