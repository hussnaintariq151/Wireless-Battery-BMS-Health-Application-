export interface ProtectionCounters {
  cellOvervoltage: number;
  cellUndervoltage: number;
  packOvervoltage: number;
  packUndervoltage: number;
  chargeOvertemp: number;
  chargeUndertemp: number;
  dischargeOvertemp: number;
  dischargeOvercurrent: number;
  shortCircuit: number;
}

export interface BmsTelemetry {
  scenarioId: string;
  packSerial: string;
  packModel: string;
  bmsProtocol: 'JBD-SP08S020 (BLE)' | 'JBD-AP21S001 (BLE)' | 'JK-B2A8S20P (BLE)';
  chemistry: 'LiFePO4 (LFP)';
  nominalVoltageV: number;
  nominalCapacityAh: number;
  remainingCapacityAh: number;
  bmsReportedSocPct: number;
  packVoltageV: number;
  restingVoltageV: number;
  currentA: number;
  cellVoltagesMv: number[];
  tempsC: number[];
  cycleCount: number;
  mosfetChargeOn: boolean;
  mosfetDischargeOn: boolean;
  balanceActiveMask: number;
  protectionBitmask: number;
  checksumValid: boolean;
  checksumHex: string;
  rawHexBasicFrame: string;
  rawHexCellFrame: string;
  protectionCounters: ProtectionCounters;
}

export type HealthTier = 'Healthy' | 'Needs Attention' | 'Weak / Replace Soon';

export type WarrantyAuditStatus =
  | 'VERIFIED_CLEAN'
  | 'BALANCING_OR_CELL_SERVICE'
  | 'CUSTOMER_ABUSE_FLAGGED';

export interface RuleCheckResult {
  label: string;
  metricValue: string;
  status: 'pass' | 'warn' | 'fail';
  detail: string;
  deduction: number;
}

export interface HealthDiagnosis {
  score: number;
  tier: HealthTier;
  headlineVerdict: string;
  plainSummary: string;
  technicianAction: string;
  warrantyAuditStatus: WarrantyAuditStatus;
  warrantyAuditLabel: string;
  warrantyAuditReason: string;
  bmsSocIllusionNote: string | null;
  minCellMv: number;
  maxCellMv: number;
  avgCellMv: number;
  deltaVMv: number;
  weakestCellIndex: number; // 1-based cell number
  strongestCellIndex: number; // 1-based cell number
  voltageSagMv: number;
  dcirPerCellMohm: number;
  totalAbuseEvents: number;
  checks: {
    imbalance: RuleCheckResult;
    voltageSag: RuleCheckResult;
    abuseAndThermal: RuleCheckResult;
  };
}

export interface DemoScenario {
  id: 'healthy' | 'weak_cell' | 'warranty_abuse';
  badge: string;
  title: string;
  subtitle: string;
  b2bPitchHook: string;
  telemetry: BmsTelemetry;
}
