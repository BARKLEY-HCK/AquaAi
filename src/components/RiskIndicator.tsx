import { AlertOctagon, AlertTriangle, CheckCircle2, CircleDashed } from 'lucide-react';
import type { SalinityAnalysis, SourceWithLatest } from '../types';

export type RiskLevelKey = SourceWithLatest['indicatorLevel'];

const RISK_STYLES: Record<
  RiskLevelKey,
  {
    label: string;
    shortLabel: string;
    color: string;
    bg: string;
    border: string;
    Icon: typeof CheckCircle2;
  }
> = {
  low: {
    label: 'Low Risk',
    shortLabel: 'Low',
    color: '#22C55E',
    bg: 'rgba(34, 197, 94, 0.12)',
    border: 'rgba(34, 197, 94, 0.35)',
    Icon: CheckCircle2,
  },
  moderate: {
    label: 'Moderate Risk',
    shortLabel: 'Moderate',
    color: '#F59E0B',
    bg: 'rgba(245, 158, 11, 0.12)',
    border: 'rgba(245, 158, 11, 0.35)',
    Icon: AlertTriangle,
  },
  elevated: {
    label: 'High Risk',
    shortLabel: 'High',
    color: '#EF4444',
    bg: 'rgba(239, 68, 68, 0.12)',
    border: 'rgba(239, 68, 68, 0.38)',
    Icon: AlertOctagon,
  },
  unassessed: {
    label: 'No Readings',
    shortLabel: 'Unassessed',
    color: '#94A3B8',
    bg: 'rgba(148, 163, 184, 0.1)',
    border: 'rgba(148, 163, 184, 0.25)',
    Icon: CircleDashed,
  },
};

export function mapAnalysisRiskToKey(
  indicator: SalinityAnalysis['riskIndicator']
): RiskLevelKey {
  switch (indicator) {
    case 'Low Indicator':
      return 'low';
    case 'Moderate Indicator':
      return 'moderate';
    case 'Elevated Indicator':
      return 'elevated';
    default:
      return 'unassessed';
  }
}

interface RiskIndicatorProps {
  level: RiskLevelKey;
  customLabel?: string;
  compact?: boolean;
}

export function RiskIndicator({
  level,
  customLabel,
  compact = false,
}: RiskIndicatorProps) {
  const cfg = RISK_STYLES[level];
  const Icon = cfg.Icon;

  return (
    <span
      className="inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold whitespace-nowrap shrink-0"
      style={{
        color: cfg.color,
        backgroundColor: cfg.bg,
        border: `1px solid ${cfg.border}`,
      }}
    >
      <Icon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
      <span>{customLabel ?? (compact ? cfg.shortLabel : cfg.label)}</span>
    </span>
  );
}
