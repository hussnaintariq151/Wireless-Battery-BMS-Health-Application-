import React from 'react';
import { HealthTier } from '../core/types';

interface ScoreGaugeProps {
  score: number;
  tier: HealthTier;
}

export const ScoreGauge: React.FC<ScoreGaugeProps> = ({ score, tier }) => {
  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const strokeDashoffset = circumference - (clamped / 100) * circumference;

  const colorConfig =
    tier === 'Healthy'
      ? {
          stroke: '#10b981',
          glow: 'drop-shadow(0 0 12px rgba(16,185,129,0.45))',
          badgeBg: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
        }
      : tier === 'Needs Attention'
      ? {
          stroke: '#f59e0b',
          glow: 'drop-shadow(0 0 12px rgba(245,158,11,0.45))',
          badgeBg: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
        }
      : {
          stroke: '#ef4444',
          glow: 'drop-shadow(0 0 12px rgba(239,68,68,0.45))',
          badgeBg: 'bg-red-500/15 text-red-300 border-red-500/30',
        };

  return (
    <div className="flex flex-col items-center justify-center">
      <div className="relative w-32 h-32 flex items-center justify-center">
        <svg className="w-full h-full -rotate-90" viewBox="0 0 128 128">
          <circle
            cx="64"
            cy="64"
            r={radius}
            stroke="rgba(148, 163, 184, 0.15)"
            strokeWidth="10"
            fill="transparent"
          />
          <circle
            cx="64"
            cy="64"
            r={radius}
            stroke={colorConfig.stroke}
            strokeWidth="10"
            strokeLinecap="round"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            style={{
              filter: colorConfig.glow,
              transition: 'stroke-dashoffset 0.55s cubic-bezier(0.22, 1, 0.36, 1)',
            }}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-3xl font-extrabold tracking-tight text-white tabular-nums">
            {clamped}
          </span>
          <span className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
            / 100 Health
          </span>
        </div>
      </div>
      <span
        className={`mt-2 px-2.5 py-0.5 text-xs font-semibold rounded-full border ${colorConfig.badgeBg}`}
      >
        {tier}
      </span>
    </div>
  );
};
