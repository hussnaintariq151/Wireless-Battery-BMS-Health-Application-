import {
  buildJbdBasicFrameHex,
  buildJbdCellFrameHex,
  parseJbdBasicFrame,
  parseJbdCellFrame,
} from './jbdParser';
import { BmsTelemetry, DemoScenario, ProtectionCounters } from './types';

function createScenarioTelemetry(params: {
  scenarioId: string;
  packSerial: string;
  packModel: string;
  bmsProtocol: BmsTelemetry['bmsProtocol'];
  nominalVoltageV: number;
  nominalCapacityAh: number;
  remainingCapacityAh: number;
  bmsReportedSocPct: number;
  restingVoltageV: number;
  currentA: number;
  cellVoltagesMv: number[];
  tempsC: number[];
  cycleCount: number;
  balanceMask: number;
  protectionMask: number;
  mosfetChargeOn: boolean;
  mosfetDischargeOn: boolean;
  protectionCounters: ProtectionCounters;
}): BmsTelemetry {
  const packVoltageV = Number(
    (params.cellVoltagesMv.reduce((a, b) => a + b, 0) / 1000).toFixed(2)
  );

  const rawHexBasicFrame = buildJbdBasicFrameHex({
    packVoltageV,
    currentA: params.currentA,
    remainingCapacityAh: params.remainingCapacityAh,
    nominalCapacityAh: params.nominalCapacityAh,
    cycleCount: params.cycleCount,
    balanceMask: params.balanceMask,
    protectionMask: params.protectionMask,
    bmsSocPct: params.bmsReportedSocPct,
    mosfetChargeOn: params.mosfetChargeOn,
    mosfetDischargeOn: params.mosfetDischargeOn,
    cellCount: params.cellVoltagesMv.length,
    tempsC: params.tempsC,
  });

  const rawHexCellFrame = buildJbdCellFrameHex(params.cellVoltagesMv);

  // Run through the real JBD hex parser + checksum verifier!
  const parsedBasic = parseJbdBasicFrame(rawHexBasicFrame);
  const parsedCells = parseJbdCellFrame(rawHexCellFrame);

  return {
    scenarioId: params.scenarioId,
    packSerial: params.packSerial,
    packModel: params.packModel,
    bmsProtocol: params.bmsProtocol,
    chemistry: 'LiFePO4 (LFP)',
    nominalVoltageV: params.nominalVoltageV,
    nominalCapacityAh: parsedBasic.nominalCapacityAh,
    remainingCapacityAh: parsedBasic.remainingCapacityAh,
    bmsReportedSocPct: parsedBasic.bmsReportedSocPct,
    packVoltageV: parsedBasic.packVoltageV,
    restingVoltageV: params.restingVoltageV,
    currentA: parsedBasic.currentA,
    cellVoltagesMv: parsedCells.cellVoltagesMv,
    tempsC: parsedBasic.tempsC,
    cycleCount: parsedBasic.cycleCount,
    mosfetChargeOn: parsedBasic.mosfetChargeOn,
    mosfetDischargeOn: parsedBasic.mosfetDischargeOn,
    balanceActiveMask: parsedBasic.balanceActiveMask,
    protectionBitmask: parsedBasic.protectionBitmask,
    checksumValid: parsedBasic.checksumValid && parsedCells.checksumValid,
    checksumHex: parsedBasic.checksumHex,
    rawHexBasicFrame,
    rawHexCellFrame,
    protectionCounters: params.protectionCounters,
  };
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: 'weak_cell',
    badge: 'Scenario 1 · Silent Drift',
    title: 'Hidden Weak Cell #4',
    subtitle: 'BMS says "84% OK" — Cell #4 sags 94 mV on load',
    b2bPitchHook:
      'Catches unbalanced/weak cells during maintenance or used-pack inspection BEFORE customer inverter trips at night.',
    telemetry: createScenarioTelemetry({
      scenarioId: 'weak_cell',
      packSerial: 'LFP-24200-PK0842',
      packModel: '25.6V 200Ah Wall-Mount Solar Pack (8S)',
      bmsProtocol: 'JBD-SP08S020 (BLE)',
      nominalVoltageV: 25.6,
      nominalCapacityAh: 200,
      remainingCapacityAh: 168.0,
      bmsReportedSocPct: 84,
      restingVoltageV: 26.82,
      currentA: -42.5,
      cellVoltagesMv: [3268, 3271, 3265, 3178, 3272, 3269, 3266, 3270],
      tempsC: [33.4, 31.8, 32.1],
      cycleCount: 312,
      balanceMask: 0x0000,
      protectionMask: 0x0000,
      mosfetChargeOn: true,
      mosfetDischargeOn: true,
      protectionCounters: {
        cellOvervoltage: 0,
        cellUndervoltage: 0,
        packOvervoltage: 0,
        packUndervoltage: 0,
        chargeOvertemp: 0,
        chargeUndertemp: 0,
        dischargeOvertemp: 0,
        dischargeOvercurrent: 0,
        shortCircuit: 0,
      },
    }),
  },
  {
    id: 'warranty_abuse',
    badge: 'Scenario 2 · Warranty Dispute',
    title: 'Customer Abuse Catcher',
    subtitle: '14x Deep Over-Discharge & 54°C Thermal Abuse',
    b2bPitchHook:
      'Saves battery brands & solar installers thousands by proving whether a dead return failed from cell defect vs. customer abuse.',
    telemetry: createScenarioTelemetry({
      scenarioId: 'warranty_abuse',
      packSerial: 'LFP-12280-WR9104',
      packModel: '12.8V 280Ah Backup / RV Pack (4S)',
      bmsProtocol: 'JBD-AP21S001 (BLE)',
      nominalVoltageV: 12.8,
      nominalCapacityAh: 280,
      remainingCapacityAh: 156.8,
      bmsReportedSocPct: 56,
      restingVoltageV: 13.02,
      currentA: -65.0,
      cellVoltagesMv: [3045, 2938, 3062, 3015],
      tempsC: [54.2, 51.6, 52.4],
      cycleCount: 684,
      balanceMask: 0x0005,
      protectionMask: 0x0082,
      mosfetChargeOn: true,
      mosfetDischargeOn: false,
      protectionCounters: {
        cellOvervoltage: 2,
        cellUndervoltage: 9,
        packOvervoltage: 1,
        packUndervoltage: 5,
        chargeOvertemp: 3,
        chargeUndertemp: 1,
        dischargeOvertemp: 4,
        dischargeOvercurrent: 6,
        shortCircuit: 2,
      },
    }),
  },
  {
    id: 'healthy',
    badge: 'Scenario 3 · Install Sign-Off',
    title: 'Healthy Grade-A Pack',
    subtitle: '98/100 Score · 11 mV Spread · Handover Proof',
    b2bPitchHook:
      'Gives installers & sellers a branded 1-page Commissioning Certificate at installation handover to build instant premium trust.',
    telemetry: createScenarioTelemetry({
      scenarioId: 'healthy',
      packSerial: 'LFP-24100-nw2091',
      packModel: '25.6V 100Ah Home Solar Pack (8S)',
      bmsProtocol: 'JBD-SP08S020 (BLE)',
      nominalVoltageV: 25.6,
      nominalCapacityAh: 100,
      remainingCapacityAh: 92.4,
      bmsReportedSocPct: 92,
      restingVoltageV: 26.78,
      currentA: -28.0,
      cellVoltagesMv: [3318, 3321, 3315, 3319, 3322, 3314, 3325, 3320],
      tempsC: [28.4, 27.1, 27.5],
      cycleCount: 46,
      balanceMask: 0x0000,
      protectionMask: 0x0000,
      mosfetChargeOn: true,
      mosfetDischargeOn: true,
      protectionCounters: {
        cellOvervoltage: 0,
        cellUndervoltage: 0,
        packOvervoltage: 0,
        packUndervoltage: 0,
        chargeOvertemp: 0,
        chargeUndertemp: 0,
        dischargeOvertemp: 0,
        dischargeOvercurrent: 0,
        shortCircuit: 0,
      },
    }),
  },
];
