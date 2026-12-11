import type { UserRole } from '../types/auth'

const ROLE_STYLES: Record<UserRole, { label: string; className: string }> = {
  DONOR: {
    label: 'Người giúp đỡ',
    className: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  RECIPIENT: {
    label: 'Người cần giúp đỡ',
    className: 'bg-violet-100 text-violet-800 border-violet-200',
  },
  CHARITY_ORG: {
    label: 'Tổ chức thiện nguyện',
    className: 'bg-emerald-100 text-emerald-800 border-emerald-200',
  },
  ADMIN: {
    label: 'Kiểm duyệt viên',
    className: 'bg-slate-200 text-navy-900 border-slate-300',
  },
}

export function RoleBadge({ role }: { role: UserRole }) {
  const cfg = ROLE_STYLES[role]
  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${cfg.className}`}
    >
      {cfg.label}
    </span>
  )
}
