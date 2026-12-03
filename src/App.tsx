import React, { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Award,
  BatteryCharging,
  Building2,
  CheckCircle2,
  Download,
  FileCheck2,
  Flame,
  Gauge,
  Radio,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Terminal,
  Wrench,
  Zap,
} from 'lucide-react';
import { DEMO_SCENARIOS } from './core/mockScenarios';
import { runHealthDiagnosis } from './core/healthEngine';
import { ScoreGauge } from './components/ScoreGauge';
import { CellBarsChart } from './components/CellBarsChart';
import { RawTelemetryPanel } from './components/RawTelemetryPanel';
import { generateHealthCertificatePdf } from './utils/pdfGenerator';

export const App: React.FC = () => {
  const [selectedScenarioId, setSelectedScenarioId] = useState<string>('weak_cell');
  const [viewMode, setViewMode] = useState<'diagnosis' | 'raw'>('diagnosis');
  const [companyName, setCompanyName] = useState<string>('Apex Solar & Lithium');
  const [inspectorName, setInspectorName] = useState<string>('Tech #04 — Installation & Warranty');
  const [pdfDownloadedToast, setPdfDownloadedToast] = useState<boolean>(false);

  const activeScenario = useMemo(
    () =>
      DEMO_SCENARIOS.find((s) => s.id === selectedScenarioId) ?? DEMO_SCENARIOS[0],
    [selectedScenarioId]
  );

  const diagnosis = useMemo(
    () => runHealthDiagnosis(activeScenario.telemetry),
    [activeScenario]
  );

  const handleDownloadPdf = () => {
    generateHealthCertificatePdf(activeScenario.telemetry, diagnosis, {
      companyName,
      inspectorName,
    });
    setPdfDownloadedToast(true);
    window.setTimeout(() => setPdfDownloadedToast(false), 3200);
  };

  const telemetry = activeScenario.telemetry;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 pb-12">
      {/* Top B2B Demo Control Header */}
      <header className="sticky top-0 z-30 backdrop-blur-md bg-slate-950/90 border-b border-slate-800/80">
        <div className="max-w-6xl mx-auto px-4 py-3 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <BatteryCharging className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="font-extrabold tracking-tight text-base text-white">
                  CellProof
                </span>
                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-emerald-500/15 text-emerald-300 border border-emerald-500/30">
                  B2B Interactive Demo
                </span>
              </div>
              <p className="text-xs text-slate-400 hidden sm:block">
                Raw Bluetooth BMS Bytes → Electrochemistry Diagnosis → White-Label PDF Certificate
              </p>
            </div>
          </div>

          {/* Live White-Label Brand Input */}
          <div className="flex items-center gap-2 bg-slate-900 border border-slate-800 rounded-xl px-3 py-1.5 w-full sm:w-auto">
            <Building2 className="w-4 h-4 text-emerald-400 shrink-0" />
            <div className="flex flex-col flex-1 sm:w-56">
              <label className="text-[10px] uppercase tracking-wider text-slate-400 font-semibold">
                White-Label Partner Brand (Live PDF)
              </label>
              <input
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Enter prospect company name..."
                className="bg-transparent text-xs font-semibold text-white focus:outline-none placeholder:text-slate-600"
              />
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 pt-5 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: B2B Pitch Scenario Switcher & Value Prop */}
        <section className="lg:col-span-5 space-y-4">
          <div className="bg-slate-900/70 border border-slate-800 rounded-2xl p-4">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                1. Pick a Live Battery Scenario
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Simulated BLE Stream
              </span>
            </div>

            <div className="space-y-2.5">
              {DEMO_SCENARIOS.map((sc) => {
                const isSelected = sc.id === selectedScenarioId;
                const scDiag = runHealthDiagnosis(sc.telemetry);
                const scoreBadgeClass =
                  scDiag.tier === 'Healthy'
                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30'
                    : scDiag.tier === 'Needs Attention'
                    ? 'bg-amber-500/15 text-amber-300 border-amber-500/30'
                    : 'bg-red-500/15 text-red-300 border-red-500/30';

                return (
                  <button
                    key={sc.id}
                    onClick={() => setSelectedScenarioId(sc.id)}
                    className={`w-full text-left p-3.5 rounded-xl border transition-all ${
                      isSelected
                        ? 'bg-slate-800/95 border-emerald-500/60 shadow-lg shadow-emerald-500/5 ring-1 ring-emerald-500/40'
                        : 'bg-slate-950/60 border-slate-800/90 hover:border-slate-700'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2 mb-1">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        {sc.badge}
                      </span>
                      <span
                        className={`text-xs font-mono font-bold px-2 py-0.5 rounded-md border ${scoreBadgeClass}`}
                      >
                        {scDiag.score}/100
                      </span>
                    </div>
                    <div className="font-bold text-sm text-white">{sc.title}</div>
                    <div className="text-xs text-slate-400 mt-0.5">{sc.subtitle}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Commercial B2B Pitch Angle Box */}
          <div className="bg-gradient-to-br from-emerald-950/40 via-slate-900 to-slate-900 border border-emerald-500/25 rounded-2xl p-4 space-y-3">
            <div className="flex items-center gap-2 text-emerald-300 text-xs font-bold uppercase tracking-wider">
              <Award className="w-4 h-4" />
              Why Businesses Pay For This Scenario
            </div>
            <p className="text-sm text-slate-200 leading-relaxed">
              {activeScenario.b2bPitchHook}
            </p>
            <div className="pt-2 border-t border-slate-800/80 grid grid-cols-3 gap-2 text-center">
              <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/70">
                <div className="text-xs font-bold text-white">Zero Dongles</div>
                <div className="text-[11px] text-slate-400">Direct JBD/JK BLE</div>
              </div>
              <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/70">
                <div className="text-xs font-bold text-white">100% Offline</div>
                <div className="text-[11px] text-slate-400">Field-Ready PDF</div>
              </div>
              <div className="bg-slate-950/70 rounded-lg p-2 border border-slate-800/70">
                <div className="text-xs font-bold text-white">White-Label</div>
                <div className="text-[11px] text-slate-400">Your Brand &amp; Sign-off</div>
              </div>
            </div>
          </div>

          {/* Inspector Field Customizer */}
          <div className="bg-slate-900/60 border border-slate-800 rounded-2xl p-4 space-y-2.5">
            <div className="text-xs font-semibold uppercase tracking-wider text-slate-400">
              Certificate Sign-Off Metadata
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Partner / Installer Brand
                </label>
                <input
                  type="text"
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="text-[11px] text-slate-400 block mb-1">
                  Technician / Bench ID
                </label>
                <input
                  type="text"
                  value={inspectorName}
                  onChange={(e) => setInspectorName(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-1.5 text-xs text-white focus:border-emerald-500 focus:outline-none"
                />
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Mobile App Viewport Simulation */}
        <section className="lg:col-span-7">
          <div className="bg-slate-900/95 border-2 border-slate-800 rounded-[28px] shadow-2xl overflow-hidden max-w-xl mx-auto">
            {/* Simulated Phone App Top Bar */}
            <div className="bg-slate-950 px-5 pt-4 pb-3 border-b border-slate-800/90">
              <div className="flex items-center justify-between gap-2 mb-3">
                <div>
                  <div className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400 flex items-center gap-1.5">
                    <Radio className="w-3.5 h-3.5 animate-pulse" />
                    Connected · {telemetry.bmsProtocol}
                  </div>
                  <h2 className="text-base font-bold text-white mt-0.5">
                    {companyName || 'CellProof'} Diagnostics
                  </h2>
                </div>
                <div className="text-right">
                  <div className="text-xs font-mono text-slate-300 font-semibold">
                    {telemetry.packSerial}
                  </div>
                  <div className="text-[11px] text-slate-500">
                    {telemetry.packModel}
                  </div>
                </div>
              </div>

              {/* Before / After Toggle: Raw Chinese BMS vs CellProof Diagnosis */}
              <div className="grid grid-cols-2 p-1 bg-slate-900 rounded-xl border border-slate-800">
                <button
                  onClick={() => setViewMode('raw')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'raw'
                      ? 'bg-slate-800 text-amber-300 shadow border border-amber-500/30'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  Raw BMS Numbers (40+)
                </button>
                <button
                  onClick={() => setViewMode('diagnosis')}
                  className={`flex items-center justify-center gap-1.5 py-2 rounded-lg text-xs font-semibold transition ${
                    viewMode === 'diagnosis'
                      ? 'bg-emerald-500 text-slate-950 font-bold shadow'
                      : 'text-slate-400 hover:text-slate-200'
                  }`}
                >
                  <Activity className="w-3.5 h-3.5" />
                  Chemistry Diagnosis
                </button>
              </div>
            </div>

            {/* App Body */}
            <div className="p-5 space-y-4">
              {viewMode === 'raw' ? (
                <RawTelemetryPanel
                  telemetry={telemetry}
                  onSwitchToDiagnosis={() => setViewMode('diagnosis')}
                />
              ) : (
                <>
                  {/* BMS SoC Illusion Callout (if BMS lies!) */}
                  {diagnosis.bmsSocIllusionNote && (
                    <div className="bg-amber-500/10 border border-amber-500/30 rounded-xl px-3.5 py-2.5 flex items-start gap-2.5">
                      <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
                      <p className="text-xs text-amber-100 leading-relaxed">
                        <span className="font-bold text-amber-300">
                          Silent Drift Caught:
                        </span>{' '}
                        {diagnosis.bmsSocIllusionNote}
                      </p>
                    </div>
                  )}

                  {/* Hero Score + Plain Verdict Card */}
                  <div className="bg-slate-950/90 border border-slate-800 rounded-2xl p-4 flex flex-col sm:flex-row items-center gap-4">
                    <div className="shrink-0">
                      <ScoreGauge score={diagnosis.score} tier={diagnosis.tier} />
                    </div>
                    <div className="space-y-2 text-center sm:text-left">
                      <div
                        className={`inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-md border ${
                          diagnosis.warrantyAuditStatus === 'VERIFIED_CLEAN'
                            ? 'bg-emerald-500/10 text-emerald-300 border-emerald-500/30'
                            : diagnosis.warrantyAuditStatus ===
                              'BALANCING_OR_CELL_SERVICE'
                            ? 'bg-amber-500/10 text-amber-300 border-amber-500/30'
                            : 'bg-red-500/10 text-red-300 border-red-500/30'
                        }`}
                      >
                        {diagnosis.warrantyAuditStatus === 'VERIFIED_CLEAN' ? (
                          <ShieldCheck className="w-3.5 h-3.5" />
                        ) : (
                          <ShieldAlert className="w-3.5 h-3.5" />
                        )}
                        {diagnosis.warrantyAuditLabel}
                      </div>

                      <h3 className="text-base font-extrabold text-white leading-snug">
                        {diagnosis.headlineVerdict}
                      </h3>
                      <p className="text-xs text-slate-300 leading-relaxed">
                        {diagnosis.plainSummary}
                      </p>
                    </div>
                  </div>

                  {/* Quick Live Pack Strip */}
                  <div className="grid grid-cols-4 gap-2">
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] uppercase text-slate-400">Pack V</div>
                      <div className="text-sm font-mono font-bold text-white mt-0.5">
                        {telemetry.packVoltageV.toFixed(2)}V
                      </div>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] uppercase text-slate-400">Load</div>
                      <div className="text-sm font-mono font-bold text-cyan-300 mt-0.5">
                        {telemetry.currentA.toFixed(1)}A
                      </div>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] uppercase text-slate-400">Peak Temp</div>
                      <div
                        className={`text-sm font-mono font-bold mt-0.5 ${
                          Math.max(...telemetry.tempsC) >= 45
                            ? 'text-red-400'
                            : 'text-white'
                        }`}
                      >
                        {Math.max(...telemetry.tempsC)}°C
                      </div>
                    </div>
                    <div className="bg-slate-950/80 border border-slate-800 rounded-xl p-2.5 text-center">
                      <div className="text-[10px] uppercase text-slate-400">Cycles</div>
                      <div className="text-sm font-mono font-bold text-white mt-0.5">
                        {telemetry.cycleCount}
                      </div>
                    </div>
                  </div>

                  {/* Individual Cell Voltage Bars */}
                  <CellBarsChart
                    cellVoltagesMv={telemetry.cellVoltagesMv}
                    weakestCellIndex={diagnosis.weakestCellIndex}
                    deltaVMv={diagnosis.deltaVMv}
                    avgCellMv={diagnosis.avgCellMv}
                  />

                  {/* 3 Electrochemistry Rules Cards */}
                  <div className="space-y-2">
                    <h4 className="text-xs font-semibold uppercase tracking-wider text-slate-400 px-0.5">
                      Deterministic Chemistry Checks
                    </h4>
                    {[
                      {
                        icon: Gauge,
                        data: diagnosis.checks.imbalance,
                      },
                      {
                        icon: Zap,
                        data: diagnosis.checks.voltageSag,
                      },
                      {
                        icon: Flame,
                        data: diagnosis.checks.abuseAndThermal,
                      },
                    ].map(({ icon: Icon, data }) => {
                      const statusColors =
                        data.status === 'pass'
                          ? 'border-emerald-500/25 bg-emerald-500/5 text-emerald-300'
                          : data.status === 'warn'
                          ? 'border-amber-500/30 bg-amber-500/5 text-amber-300'
                          : 'border-red-500/30 bg-red-500/5 text-red-300';

                      return (
                        <div
                          key={data.label}
                          className={`border rounded-xl p-3 ${statusColors}`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="flex items-center gap-2 text-xs font-bold text-white">
                              <Icon className="w-4 h-4 shrink-0" />
                              {data.label}
                            </span>
                            <span className="font-mono text-xs font-bold">
                              {data.metricValue}
                            </span>
                          </div>
                          <p className="text-xs text-slate-300 mt-1 leading-relaxed">
                            {data.detail}
                          </p>
                        </div>
                      );
                    })}
                  </div>

                  {/* Recommended Technician Action */}
                  <div className="bg-slate-950 border border-slate-800 rounded-xl p-3.5 flex items-start gap-2.5">
                    <Wrench className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                    <div className="text-xs leading-relaxed">
                      <span className="font-bold text-white block mb-0.5">
                        Recommended Action:
                      </span>
                      <span className="text-slate-300">
                        {diagnosis.technicianAction}
                      </span>
                    </div>
                  </div>

                  {/* 1-Click Branded PDF Certificate CTA */}
                  <div className="pt-1">
                    <button
                      onClick={handleDownloadPdf}
                      className="w-full py-3.5 px-4 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-400 hover:from-emerald-400 hover:to-teal-300 text-slate-950 font-extrabold text-sm flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition active:scale-[0.99]"
                    >
                      <Download className="w-4 h-4" />
                      Download 1-Page PDF Certificate ({companyName || 'Branded'})
                    </button>

                    {pdfDownloadedToast && (
                      <div className="mt-2.5 bg-emerald-500/15 border border-emerald-500/30 text-emerald-200 rounded-xl px-3 py-2 text-xs flex items-center justify-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>
                          Signed PDF Certificate generated for{' '}
                          <strong>{companyName || 'CellProof'}</strong>!
                        </span>
                      </div>
                    )}

                    <div className="mt-2 flex items-center justify-center gap-1.5 text-[11px] text-slate-500">
                      <FileCheck2 className="w-3.5 h-3.5 text-slate-400" />
                      Generates 100% offline timestamped PDF with CRC-verified BMS proof
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  );
};

export default App;
