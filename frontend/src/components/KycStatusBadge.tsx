import { AlertCircle, CheckCircle2, Clock, ShieldAlert } from 'lucide-react'
import type { KycStatus } from '../types/auth'

interface KycStatusBadgeProps {
  status: KycStatus
  compact?: boolean
}

const KYC_STYLES: Record<
  KycStatus,
  { label: string; shortLabel: string; className: string; Icon: typeof CheckCircle2 }
> = {
  UNVERIFIED: {
    label: 'Chưa xác minh KYC',
    shortLabel: 'Chưa KYC',
    className: 'bg-slate-100 text-slate-700 border-slate-300',
    Icon: ShieldAlert,
  },
  PENDING: {
    label: 'Đang chờ duyệt KYC',
    shortLabel: 'Chờ KYC',
    className: 'bg-amber-100 text-amber-800 border-amber-300',
    Icon: Clock,
  },
  APPROVED: {
    label: 'Đã xác minh KYC',
    shortLabel: 'Đã KYC',
    className: 'bg-brand-100 text-brand-800 border-brand-200',
    Icon: CheckCircle2,
  },
  REJECTED: {
    label: 'KYC bị từ chối',
    shortLabel: 'KYC từ chối',
    className: 'bg-red-100 text-red-800 border-red-300',
    Icon: AlertCircle,
  },
}

export function KycStatusBadge({ status, compact = false }: KycStatusBadgeProps) {
  const cfg = KYC_STYLES[status]
  const Icon = cfg.Icon

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold whitespace-nowrap ${cfg.className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" />
      <span>{compact ? cfg.shortLabel : cfg.label}</span>
    </span>
  )
}
