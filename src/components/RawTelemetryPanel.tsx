import React from 'react';
import { BmsTelemetry } from '../core/types';
import { Cpu, AlertCircle } from 'lucide-react';

interface RawTelemetryPanelProps {
  telemetry: BmsTelemetry;
  onSwitchToDiagnosis: () => void;
}

export const RawTelemetryPanel: React.FC<RawTelemetryPanelProps> = ({
  telemetry,
  onSwitchToDiagnosis,
}) => {
  const pc = telemetry.protectionCounters;
  const rawRegisters = [
    { k: 'REG_PACK_V', v: `${telemetry.packVoltageV.toFixed(2)} V` },
    { k: 'REG_CURR_I', v: `${telemetry.currentA.toFixed(1)} A` },
    { k: 'REG_REM_CAP', v: `${telemetry.remainingCapacityAh.toFixed(1)} Ah` },
    { k: 'REG_NOM_CAP', v: `${telemetry.nominalCapacityAh} Ah` },
    { k: 'REG_RSOC', v: `${telemetry.bmsReportedSocPct}% (Drift)` },
    { k: 'REG_CYCLES', v: `${telemetry.cycleCount}` },
    { k: 'CHG_MOS_ST', v: telemetry.mosfetChargeOn ? '0x01 ON' : '0x00 OFF' },
    { k: 'DSG_MOS_ST', v: telemetry.mosfetDischargeOn ? '0x01 ON' : '0x00 OFF' },
    { k: 'BAL_STAT_LO', v: `0x${telemetry.balanceActiveMask.toString(16).padStart(4, '0').toUpperCase()}` },
    { k: 'PROT_BITMSK', v: `0x${telemetry.protectionBitmask.toString(16).padStart(4, '0').toUpperCase()}` },
    { k: 'NTC_MOSFET', v: `${telemetry.tempsC[0] ?? 25}°C` },
    { k: 'NTC_PROBE_1', v: `${telemetry.tempsC[1] ?? 25}°C` },
    { k: 'NTC_PROBE_2', v: `${telemetry.tempsC[2] ?? 25}°C` },
    { k: 'CNT_CELL_OVP', v: `${pc.cellOvervoltage}` },
    { k: 'CNT_CELL_UVP', v: `${pc.cellUndervoltage}` },
    { k: 'CNT_PACK_UVP', v: `${pc.packUndervoltage}` },
    { k: 'CNT_CHG_OTP', v: `${pc.chargeOvertemp}` },
    { k: 'CNT_CHG_UTP', v: `${pc.chargeUndertemp}` },
    { k: 'CNT_DSG_OTP', v: `${pc.dischargeOvertemp}` },
    { k: 'CNT_SCT_ERR', v: `${pc.shortCircuit}` },
  ];

  return (
    <div className="space-y-3.5">
      {/* Problem Callout Banner */}
      <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl p-3 flex items-start gap-2.5">
        <AlertCircle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
        <div className="text-xs text-amber-100/90 leading-relaxed">
          <span className="font-semibold text-amber-300">
            What Default Chinese BMS Apps Show:
          </span>{' '}
          40+ raw registers &amp; hex flags. Notice how the BMS says{' '}
          <span className="font-mono font-bold underline">
            RSOC: {telemetry.bmsReportedSocPct}%
          </span>{' '}
          without telling the technician if a cell is sagging or if warranty abuse occurred.
        </div>
      </div>

      {/* Live BLE Hex Frame Stream */}
      <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 font-mono text-[11px]">
        <div className="flex items-center justify-between text-slate-400 mb-2">
          <span className="flex items-center gap-1.5 text-emerald-400 font-semibold">
            <Cpu className="w-3.5 h-3.5" />
            BLE Notify {telemetry.bmsProtocol}
          </span>
          <span className="text-emerald-400 bg-emerald-500/10 px-2 py-0.5 rounded border border-emerald-500/20">
            CRC {telemetry.checksumHex} ✓
          </span>
        </div>
        <div className="space-y-1.5 text-slate-300 break-all leading-relaxed">
          <div>
            <span className="text-slate-500">[0x03 Basic] </span>
            {telemetry.rawHexBasicFrame}
          </div>
          <div>
            <span className="text-slate-500">[0x04 Cells] </span>
            {telemetry.rawHexCellFrame}
          </div>
        </div>
      </div>

      {/* Dense Raw Cell Millivolts Grid */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
        <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
          Raw Cell Millivolt Registers (mV)
        </div>
        <div className="grid grid-cols-4 gap-1.5 font-mono text-xs">
          {telemetry.cellVoltagesMv.map((mv, i) => (
            <div
              key={i}
              className="bg-slate-950 border border-slate-800 rounded px-2 py-1.5 flex flex-col"
            >
              <span className="text-[10px] text-slate-500">
                C{String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-slate-200">{mv}</span>
            </div>
          ))}
        </div>
      </div>

      {/* 20 Raw Register Dump */}
      <div className="bg-slate-900/80 border border-slate-800 rounded-xl p-3">
        <div className="text-[11px] font-mono uppercase text-slate-400 mb-2">
          Uninterpreted Telemetry &amp; EEPROM Counters
        </div>
        <div className="grid grid-cols-2 gap-1.5 font-mono text-[11px]">
          {rawRegisters.map((item) => (
            <div
              key={item.k}
              className="bg-slate-950/90 border border-slate-800/80 rounded px-2 py-1 flex items-center justify-between"
            >
              <span className="text-slate-500">{item.k}</span>
              <span className="text-slate-200">{item.v}</span>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={onSwitchToDiagnosis}
        className="w-full py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm transition shadow-lg shadow-emerald-500/20"
      >
        Run Electrochemistry Diagnosis →
      </button>
    </div>
  );
};
