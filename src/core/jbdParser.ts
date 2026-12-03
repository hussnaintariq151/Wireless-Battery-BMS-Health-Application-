/**
 * JBD (Xiaoxiang) Smart BMS Binary Protocol Encoder & Parser (0xDD ... 0x77)
 * Supports real 16-bit two's-complement checksum validation so V1 Capacitor BLE
 * notifications plug straight into parseJbdBasicFrame / parseJbdCellFrame.
 */

export function computeJbdChecksum(bytesWithoutHeaderAndTail: number[]): number {
  const sum = bytesWithoutHeaderAndTail.reduce((acc, b) => acc + (b & 0xff), 0);
  return (0x10000 - (sum & 0xffff)) & 0xffff;
}

export function bytesToHex(bytes: number[]): string {
  return bytes
    .map((b) => (b & 0xff).toString(16).toUpperCase().padStart(2, '0'))
    .join(' ');
}

export function hexToBytes(hex: string): number[] {
  return hex
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .map((tok) => parseInt(tok, 16));
}

function u16(hi: number, lo: number): number {
  return ((hi & 0xff) << 8) | (lo & 0xff);
}

function i16(hi: number, lo: number): number {
  const val = u16(hi, lo);
  return val >= 0x8000 ? val - 0x10000 : val;
}

function pushU16(arr: number[], val: number): void {
  const v = Math.round(val) & 0xffff;
  arr.push((v >> 8) & 0xff, v & 0xff);
}

export interface JbdBasicSeed {
  packVoltageV: number;
  currentA: number;
  remainingCapacityAh: number;
  nominalCapacityAh: number;
  cycleCount: number;
  balanceMask: number;
  protectionMask: number;
  bmsSocPct: number;
  mosfetChargeOn: boolean;
  mosfetDischargeOn: boolean;
  cellCount: number;
  tempsC: number[];
}

/**
 * Builds a genuine JBD 0x03 Basic Info response frame with valid checksum.
 */
export function buildJbdBasicFrameHex(seed: JbdBasicSeed): string {
  const payload: number[] = [];
  pushU16(payload, seed.packVoltageV * 100); // 10mV units
  const signedCurrent10mA =
    seed.currentA < 0
      ? 0x10000 + Math.round(seed.currentA * 100)
      : Math.round(seed.currentA * 100);
  pushU16(payload, signedCurrent10mA);
  pushU16(payload, seed.remainingCapacityAh * 100); // 10mAh units
  pushU16(payload, seed.nominalCapacityAh * 100);
  pushU16(payload, seed.cycleCount);
  pushU16(payload, 0x2c83); // production date stamp
  pushU16(payload, seed.balanceMask);
  pushU16(payload, 0x0000); // balance high
  pushU16(payload, seed.protectionMask);
  payload.push(0x24); // software version v2.4
  payload.push(Math.max(0, Math.min(100, Math.round(seed.bmsSocPct))));
  const mosByte =
    (seed.mosfetChargeOn ? 0x01 : 0x00) | (seed.mosfetDischargeOn ? 0x02 : 0x00);
  payload.push(mosByte);
  payload.push(seed.cellCount & 0xff);
  payload.push(seed.tempsC.length & 0xff);
  for (const tC of seed.tempsC) {
    const rawKelvin10 = Math.round(tC * 10 + 2731);
    pushU16(payload, rawKelvin10);
  }

  const headerAndBody = [0x03, 0x00, payload.length, ...payload];
  const checksum = computeJbdChecksum(headerAndBody.slice(1)); // status + len + payload
  const frame = [
    0xdd,
    ...headerAndBody,
    (checksum >> 8) & 0xff,
    checksum & 0xff,
    0x77,
  ];
  return bytesToHex(frame);
}

/**
 * Builds a genuine JBD 0x04 Cell Voltages response frame with valid checksum.
 */
export function buildJbdCellFrameHex(cellVoltagesMv: number[]): string {
  const payload: number[] = [];
  for (const mv of cellVoltagesMv) {
    pushU16(payload, mv);
  }
  const headerAndBody = [0x04, 0x00, payload.length, ...payload];
  const checksum = computeJbdChecksum(headerAndBody.slice(1));
  const frame = [
    0xdd,
    ...headerAndBody,
    (checksum >> 8) & 0xff,
    checksum & 0xff,
    0x77,
  ];
  return bytesToHex(frame);
}

export interface ParsedJbdBasic {
  packVoltageV: number;
  currentA: number;
  remainingCapacityAh: number;
  nominalCapacityAh: number;
  cycleCount: number;
  balanceActiveMask: number;
  protectionBitmask: number;
  bmsReportedSocPct: number;
  mosfetChargeOn: boolean;
  mosfetDischargeOn: boolean;
  tempsC: number[];
  checksumValid: boolean;
  checksumHex: string;
}

export function parseJbdBasicFrame(hex: string): ParsedJbdBasic {
  const bytes = hexToBytes(hex);
  if (bytes.length < 27 || bytes[0] !== 0xdd || bytes[bytes.length - 1] !== 0x77) {
    throw new Error('Invalid JBD 0x03 frame boundary');
  }
  const len = bytes[3];
  const payload = bytes.slice(4, 4 + len);
  const rxChecksum = u16(bytes[4 + len], bytes[5 + len]);
  const expectedChecksum = computeJbdChecksum(bytes.slice(2, 4 + len));

  const packVoltageV = Number((u16(payload[0], payload[1]) / 100).toFixed(2));
  const currentA = Number((i16(payload[2], payload[3]) / 100).toFixed(1));
  const remainingCapacityAh = Number((u16(payload[4], payload[5]) / 100).toFixed(1));
  const nominalCapacityAh = Number((u16(payload[6], payload[7]) / 100).toFixed(0));
  const cycleCount = u16(payload[8], payload[9]);
  const balanceActiveMask = u16(payload[12], payload[13]);
  const protectionBitmask = u16(payload[16], payload[17]);
  const bmsReportedSocPct = payload[19];
  const mosByte = payload[20];
  const ntcCount = payload[22];

  const tempsC: number[] = [];
  for (let i = 0; i < ntcCount; i++) {
    const offset = 23 + i * 2;
    if (offset + 1 < payload.length) {
      const raw = u16(payload[offset], payload[offset + 1]);
      tempsC.push(Number(((raw - 2731) / 10).toFixed(1)));
    }
  }

  return {
    packVoltageV,
    currentA,
    remainingCapacityAh,
    nominalCapacityAh,
    cycleCount,
    balanceActiveMask,
    protectionBitmask,
    bmsReportedSocPct,
    mosfetChargeOn: (mosByte & 0x01) !== 0,
    mosfetDischargeOn: (mosByte & 0x02) !== 0,
    tempsC,
    checksumValid: rxChecksum === expectedChecksum,
    checksumHex: `0x${rxChecksum.toString(16).toUpperCase().padStart(4, '0')}`,
  };
}

export function parseJbdCellFrame(hex: string): {
  cellVoltagesMv: number[];
  checksumValid: boolean;
} {
  const bytes = hexToBytes(hex);
  if (bytes.length < 8 || bytes[0] !== 0xdd || bytes[bytes.length - 1] !== 0x77) {
    throw new Error('Invalid JBD 0x04 frame boundary');
  }
  const len = bytes[3];
  const payload = bytes.slice(4, 4 + len);
  const rxChecksum = u16(bytes[4 + len], bytes[5 + len]);
  const expectedChecksum = computeJbdChecksum(bytes.slice(2, 4 + len));

  const cellVoltagesMv: number[] = [];
  for (let i = 0; i + 1 < payload.length; i += 2) {
    cellVoltagesMv.push(u16(payload[i], payload[i + 1]));
  }
  return {
    cellVoltagesMv,
    checksumValid: rxChecksum === expectedChecksum,
  };
}
