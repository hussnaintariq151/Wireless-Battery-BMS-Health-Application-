import {
  BmsTelemetry,
  HealthDiagnosis,
  HealthTier,
  RuleCheckResult,
  WarrantyAuditStatus,
} from './types';

/**
 * Deterministic LiFePO4 Electrochemistry Diagnostic Engine (V1 Core)
 * Evaluates:
 *  1. Cell Imbalance (Delta V = Vmax - Vmin)
 *  2. Load Voltage Sag / Effective DCIR Proxy (Delta V_pack / Delta I)
 *  3. Protection & Abuse Logs (Deep Over-Discharge, Thermal & Plating Stress)
 */
export function runHealthDiagnosis(telemetry: BmsTelemetry): HealthDiagnosis {
  const cells = telemetry.cellVoltagesMv;
  const cellCount = Math.max(1, cells.length);

  let minCellMv = cells[0] ?? 3200;
  let maxCellMv = cells[0] ?? 3200;
  let weakestIdx = 0;
  let strongestIdx = 0;
  let sumMv = 0;

  cells.forEach((mv, idx) => {
    sumMv += mv;
    if (mv < minCellMv) {
      minCellMv = mv;
      weakestIdx = idx;
    }
    if (mv > maxCellMv) {
      maxCellMv = mv;
      strongestIdx = idx;
    }
  });

  const avgCellMv = Math.round(sumMv / cellCount);
  const deltaVMv = maxCellMv - minCellMv;
  const weakestCellIndex = weakestIdx + 1;
  const strongestCellIndex = strongestIdx + 1;

  // --- Rule 1: Cell Imbalance (Delta V) ---
  let imbalanceCheck: RuleCheckResult;
  if (deltaVMv < 30) {
    imbalanceCheck = {
      label: 'Cell Balance (ΔV)',
      metricValue: `${deltaVMv} mV`,
      status: 'pass',
      detail: `Tight cell matching across all ${cellCount}S cells (< 30 mV threshold).`,
      deduction: deltaVMv > 15 ? 2 : 0,
    };
  } else if (deltaVMv <= 80) {
    const deduction = Math.round(12 + ((deltaVMv - 30) / 50) * 12);
    imbalanceCheck = {
      label: 'Cell Balance (ΔV)',
      metricValue: `${deltaVMv} mV`,
      status: 'warn',
      detail: `Moderate drift (30–80 mV). Cell #${weakestCellIndex} (${minCellMv} mV) lags pack average (${avgCellMv} mV); top-balancing advised.`,
      deduction,
    };
  } else {
    const deduction = Math.min(38, Math.round(26 + ((deltaVMv - 80) / 80) * 12));
    imbalanceCheck = {
      label: 'Cell Balance (ΔV)',
      metricValue: `${deltaVMv} mV`,
      status: 'fail',
      detail: `Critical imbalance (> 80 mV). Weak Cell #${weakestCellIndex} (${minCellMv} mV) will trigger premature BMS low-voltage cutoff under load.`,
      deduction,
    };
  }

  // --- Rule 2: Load Voltage Sag / Resistance Proxy (R_proxy = dV / dI) ---
  const absCurrentA = Math.max(1, Math.abs(telemetry.currentA));
  const voltageSagMv = Math.max(
    0,
    Math.round((telemetry.restingVoltageV - telemetry.packVoltageV) * 1000)
  );
  const packResistanceMohm = voltageSagMv / absCurrentA;
  const dcirPerCellMohm = Number((packResistanceMohm / cellCount).toFixed(2));

  let voltageSagCheck: RuleCheckResult;
  if (dcirPerCellMohm <= 1.6) {
    voltageSagCheck = {
      label: 'Load Sag (R_proxy)',
      metricValue: `${dcirPerCellMohm} mΩ/cell`,
      status: 'pass',
      detail: `Low voltage drop (${voltageSagMv} mV @ ${absCurrentA}A load). Internal cell impedance is healthy.`,
      deduction: dcirPerCellMohm > 1.1 ? 2 : 0,
    };
  } else if (dcirPerCellMohm <= 3.2) {
    const deduction = Math.round(10 + ((dcirPerCellMohm - 1.6) / 1.6) * 12);
    voltageSagCheck = {
      label: 'Load Sag (R_proxy)',
      metricValue: `${dcirPerCellMohm} mΩ/cell`,
      status: 'warn',
      detail: `Elevated voltage sag (${voltageSagMv} mV drop @ ${absCurrentA}A). Rising internal resistance on Cell #${weakestCellIndex} reduces peak inverter surge capacity.`,
      deduction,
    };
  } else {
    const deduction = Math.min(32, Math.round(24 + (dcirPerCellMohm - 3.2) * 4));
    voltageSagCheck = {
      label: 'Load Sag (R_proxy)',
      metricValue: `${dcirPerCellMohm} mΩ/cell`,
      status: 'fail',
      detail: `Severe load sag (${voltageSagMv} mV drop @ ${absCurrentA}A). High internal resistance indicates degraded electrolyte/electrode health; inverter trip likely.`,
      deduction,
    };
  }

  // --- Rule 3: Abuse Counters, Cycle Wear & Thermal Stress ---
  const pc = telemetry.protectionCounters;
  const deepDischargeEvents = pc.cellUndervoltage + pc.packUndervoltage;
  const thermalEvents =
    pc.chargeOvertemp + pc.dischargeOvertemp + pc.chargeUndertemp;
  const electricalAbuseEvents = pc.shortCircuit + pc.dischargeOvercurrent;
  const totalAbuseEvents =
    deepDischargeEvents +
    thermalEvents +
    electricalAbuseEvents +
    pc.cellOvervoltage +
    pc.packOvervoltage;

  const maxTempC = Math.max(...telemetry.tempsC, 25);
  let cycleWearDeduction = 0;
  if (telemetry.cycleCount > 2500) cycleWearDeduction = 10;
  else if (telemetry.cycleCount > 1000) cycleWearDeduction = 5;
  else if (telemetry.cycleCount > 400) cycleWearDeduction = 2;

  let abuseCheck: RuleCheckResult;
  if (totalAbuseEvents === 0 && maxTempC < 42) {
    abuseCheck = {
      label: 'Abuse & Thermal Audit',
      metricValue: `0 Faults · ${telemetry.cycleCount} Cyc`,
      status: 'pass',
      detail: `Zero deep-discharge, over-temp, or short-circuit events across ${telemetry.cycleCount} cycles. Max temp ${maxTempC}°C.`,
      deduction: cycleWearDeduction,
    };
  } else if (deepDischargeEvents <= 2 && thermalEvents <= 1 && maxTempC < 50) {
    const deduction = Math.min(18, 8 + totalAbuseEvents * 2 + cycleWearDeduction);
    abuseCheck = {
      label: 'Abuse & Thermal Audit',
      metricValue: `${totalAbuseEvents} Events · ${telemetry.cycleCount} Cyc`,
      status: 'warn',
      detail: `Minor historical BMS cutoffs (${deepDischargeEvents} UVP, ${thermalEvents} thermal). Within normal service limits; verify charger cutoff settings.`,
      deduction,
    };
  } else {
    const deduction = Math.min(
      34,
      18 + deepDischargeEvents + thermalEvents * 2 + pc.shortCircuit * 3 + cycleWearDeduction
    );
    abuseCheck = {
      label: 'Abuse & Thermal Audit',
      metricValue: `${totalAbuseEvents} Abuse Logs · ${maxTempC}°C`,
      status: 'fail',
      detail: `BMS logged ${deepDischargeEvents}x deep over-discharge cutoffs, ${thermalEvents}x thermal/low-temp events, and ${pc.shortCircuit}x short-circuit trips.`,
      deduction,
    };
  }

  // --- Composite Score & Verdict ---
  const totalDeduction =
    imbalanceCheck.deduction + voltageSagCheck.deduction + abuseCheck.deduction;
  const score = Math.max(18, Math.min(100, 100 - totalDeduction));

  let tier: HealthTier;
  if (score >= 80) tier = 'Healthy';
  else if (score >= 50) tier = 'Needs Attention';
  else tier = 'Weak / Replace Soon';

  // --- Warranty Audit Classification (B2B Differentiator) ---
  let warrantyAuditStatus: WarrantyAuditStatus;
  let warrantyAuditLabel: string;
  let warrantyAuditReason: string;

  if (deepDischargeEvents >= 5 || thermalEvents >= 3 || pc.shortCircuit >= 2) {
    warrantyAuditStatus = 'CUSTOMER_ABUSE_FLAGGED';
    warrantyAuditLabel = 'WARRANTY VOID RISK — EXTERNAL ABUSE DETECTED';
    warrantyAuditReason = `Non-manufacturing degradation: BMS hardware counters recorded ${deepDischargeEvents}x deep over-discharge events and ${thermalEvents}x thermal violations (${maxTempC}°C peak).`;
  } else if (deltaVMv >= 30 || dcirPerCellMohm > 1.8) {
    warrantyAuditStatus = 'BALANCING_OR_CELL_SERVICE';
    warrantyAuditLabel = 'SERVICEABLE — ACTIVE BALANCING / CELL #'+ weakestCellIndex +' CHECK';
    warrantyAuditReason = `Zero user abuse detected. Pack capacity is bottlenecked by Cell #${weakestCellIndex} (${minCellMv} mV, ΔV = ${deltaVMv} mV). Eligible for active top-balancing or warranty cell service.`;
  } else {
    warrantyAuditStatus = 'VERIFIED_CLEAN';
    warrantyAuditLabel = 'CERTIFIED HEALTHY — INSTALLATION / RESALE APPROVED';
    warrantyAuditReason = `All electrochemistry parameters within Grade-A LiFePO4 tolerances (ΔV = ${deltaVMv} mV, ${dcirPerCellMohm} mΩ/cell, zero protection violations).`;
  }

  // --- Plain-English Verdict & BMS Illusion Note ---
  let headlineVerdict: string;
  let plainSummary: string;
  let technicianAction: string;
  let bmsSocIllusionNote: string | null = null;

  if (warrantyAuditStatus === 'CUSTOMER_ABUSE_FLAGGED') {
    headlineVerdict = `Severe Abuse & Thermal Degradation (${score}/100)`;
    plainSummary = `Cells show permanent internal resistance rise (${dcirPerCellMohm} mΩ/cell) and ${deltaVMv} mV spread caused by repeated deep over-discharge (${deepDischargeEvents}x) and high-temperature operation (${maxTempC}°C).`;
    technicianAction = `Reject free cell warranty replacement; attach this signed Abuse Audit PDF to claim ticket and inspect customer inverter low-voltage cutoff & ventilation.`;
    if (telemetry.bmsReportedSocPct >= 50) {
      bmsSocIllusionNote = `Default BMS screen claims "${telemetry.bmsReportedSocPct}% SoC", hiding ${totalAbuseEvents} protection violations and severe ${voltageSagMv} mV load collapse.`;
    }
  } else if (tier === 'Needs Attention') {
    headlineVerdict = `Cell #${weakestCellIndex} Weak — Active Balancing Required (${score}/100)`;
    plainSummary = `7 cells are healthy around ${maxCellMv} mV, but Cell #${weakestCellIndex} drops to ${minCellMv} mV under ${absCurrentA}A load (ΔV = ${deltaVMv} mV), cutting usable backup time early.`;
    technicianAction = `Connect 5A active balancer or bench-charge Cell #${weakestCellIndex} to 3.60V, then re-run load sag test after 24h rest.`;
    bmsSocIllusionNote = `Default Chinese BMS reports "${telemetry.bmsReportedSocPct}% SoC — Normal" via coulomb drift, completely masking Cell #${weakestCellIndex}'s ${deltaVMv} mV sag.`;
  } else {
    headlineVerdict = `Grade-A Pack Health — Ready for Handover (${score}/100)`;
    plainSummary = `Excellent cell uniformity (ΔV = ${deltaVMv} mV) and crisp load response (${dcirPerCellMohm} mΩ/cell @ ${absCurrentA}A) with zero protection faults.`;
    technicianAction = `No service needed. Export signed PDF Health Certificate for customer handover / warranty baseline.`;
  }

  return {
    score,
    tier,
    headlineVerdict,
    plainSummary,
    technicianAction,
    warrantyAuditStatus,
    warrantyAuditLabel,
    warrantyAuditReason,
    bmsSocIllusionNote,
    minCellMv,
    maxCellMv,
    avgCellMv,
    deltaVMv,
    weakestCellIndex,
    strongestCellIndex,
    voltageSagMv,
    dcirPerCellMohm,
    totalAbuseEvents,
    checks: {
      imbalance: imbalanceCheck,
      voltageSag: voltageSagCheck,
      abuseAndThermal: abuseCheck,
    },
  };
}
