import React from 'react';

interface CellBarsChartProps {
  cellVoltagesMv: number[];
  weakestCellIndex: number;
  deltaVMv: number;
  avgCellMv: number;
}

export const CellBarsChart: React.FC<CellBarsChartProps> = ({
  cellVoltagesMv,
  weakestCellIndex,
  deltaVMv,
  avgCellMv,
}) => {
  const minDomain = 2850;
  const maxDomain = 3450;

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl p-4">
      <div className="flex items-center justify-between mb-3">
        <div>
          <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
            Individual Cell Voltages ({cellVoltagesMv.length}S Pack)
          </h3>
          <p className="text-xs text-slate-400 mt-0.5">
            Pack Avg: <span className="font-mono text-slate-200">{avgCellMv} mV</span>
          </p>
        </div>
        <div
          className={`px-2.5 py-1 rounded-lg text-xs font-mono font-semibold border ${
            deltaVMv < 30
              ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
              : deltaVMv <= 80
              ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
              : 'bg-red-500/10 text-red-300 border-red-500/30'
          }`}
        >
          ΔV = {deltaVMv} mV
        </div>
      </div>

      <div className="space-y-2">
        {cellVoltagesMv.map((mv, idx) => {
          const cellNum = idx + 1;
          const isWeakest = cellNum === weakestCellIndex && deltaVMv >= 30;
          const pct = Math.max(
            12,
            Math.min(100, ((mv - minDomain) / (maxDomain - minDomain)) * 100)
          );
          const diffFromAvg = mv - avgCellMv;

          return (
            <div key={cellNum} className="flex items-center gap-2.5">
              <span
                className={`w-12 text-xs font-mono font-semibold shrink-0 ${
                  isWeakest ? 'text-red-400' : 'text-slate-400'
                }`}
              >
                Cell #{cellNum}
              </span>
              <div className="flex-1 h-5 bg-slate-800/90 rounded-md overflow-hidden relative border border-slate-700/50">
                <div
                  className={`h-full rounded-r transition-all duration-500 ${
                    isWeakest
                      ? 'bg-gradient-to-r from-red-600 to-red-400'
                      : deltaVMv < 30
                      ? 'bg-gradient-to-r from-emerald-600 to-emerald-400'
                      : 'bg-gradient-to-r from-sky-600 to-cyan-400'
                  }`}
                  style={{ width: `${pct}%` }}
                />
                {isWeakest && (
                  <span className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-bold uppercase tracking-wider text-red-200 bg-red-950/80 px-1.5 py-0.5 rounded">
                    WEAK ({diffFromAvg} mV)
                  </span>
                )}
              </div>
              <span
                className={`w-16 text-right text-xs font-mono tabular-nums shrink-0 ${
                  isWeakest ? 'text-red-300 font-bold' : 'text-slate-200'
                }`}
              >
                {(mv / 1000).toFixed(3)}V
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};
