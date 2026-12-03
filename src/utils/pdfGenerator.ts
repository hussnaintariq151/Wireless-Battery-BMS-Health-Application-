import { jsPDF } from 'jspdf';
import { BmsTelemetry, HealthDiagnosis } from '../core/types';

export interface WhiteLabelConfig {
  companyName: string;
  inspectorName: string;
}

/**
 * Sanitizes Unicode Greek symbols (Δ, Ω) that standard PDF WinAnsi fonts cannot render.
 */
function pdfSafe(text: string): string {
  return text
    .replace(/Δ/g, 'Delta-')
    .replace(/Ω/g, 'Ohm')
    .replace(/·/g, '|')
    .replace(/—/g, '-')
    .replace(/–/g, '-');
}

export function generateHealthCertificatePdf(
  telemetry: BmsTelemetry,
  diagnosis: HealthDiagnosis,
  whiteLabel: WhiteLabelConfig
): void {
  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
  });

  const brandName = (whiteLabel.companyName || 'CellProof Partner').trim();
  const inspector = (whiteLabel.inspectorName || 'Field Tech #01').trim();
  const now = new Date();
  const timestamp = now.toISOString().replace('T', ' ').slice(0, 19) + ' UTC';
  const certId = `CP-${now.getFullYear()}-${telemetry.packSerial.slice(-6).toUpperCase()}`;

  // --- 1. Top Dark Branded Header ---
  doc.setFillColor(15, 23, 42); // Slate-900
  doc.rect(0, 0, 210, 36, 'F');

  // Accent bar
  if (diagnosis.tier === 'Healthy') {
    doc.setFillColor(16, 185, 129);
  } else if (diagnosis.tier === 'Needs Attention') {
    doc.setFillColor(245, 158, 11);
  } else {
    doc.setFillColor(239, 68, 68);
  }
  doc.rect(0, 36, 210, 2, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text(pdfSafe(brandName.toUpperCase()), 14, 15);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(148, 163, 184);
  doc.text(
    'LiFePO4 Electrochemistry Diagnostic & Official Warranty Audit Certificate',
    14,
    22
  );
  doc.text(`Inspector: ${pdfSafe(inspector)}  |  BMS Frame CRC: ${telemetry.checksumHex} (Verified)`, 14, 28.5);

  // Right-aligned Certificate Metadata
  doc.setTextColor(226, 232, 240);
  doc.setFont('courier', 'bold');
  doc.setFontSize(9.5);
  doc.text(`CERT ID: ${certId}`, 196, 15, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.5);
  doc.setTextColor(148, 163, 184);
  doc.text(timestamp, 196, 22, { align: 'right' });
  doc.text('Offline Hardware-Verified Report', 196, 28.5, { align: 'right' });

  // --- 2. Battery Pack Metadata Strip ---
  let y = 45;
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, 22, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text('BATTERY PACK MODEL', 19, y + 6.5);
  doc.text('SERIAL NUMBER', 85, y + 6.5);
  doc.text('PROTOCOL / CYCLES', 132, y + 6.5);
  doc.text('LIVE LOAD STATE', 191, y + 6.5, { align: 'right' });

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9.5);
  doc.setTextColor(15, 23, 42);
  doc.text(pdfSafe(telemetry.packModel), 19, y + 13.5);
  doc.setFont('courier', 'bold');
  doc.text(pdfSafe(telemetry.packSerial), 85, y + 13.5);
  doc.setFont('helvetica', 'normal');
  doc.text(`${pdfSafe(telemetry.bmsProtocol)} (${telemetry.cycleCount} cyc)`, 132, y + 13.5);
  doc.text(
    `${telemetry.packVoltageV.toFixed(2)}V @ ${telemetry.currentA.toFixed(1)}A`,
    191,
    y + 13.5,
    { align: 'right' }
  );

  doc.setFontSize(8);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Chemistry: ${telemetry.chemistry}  |  Nominal: ${telemetry.nominalVoltageV}V ${telemetry.nominalCapacityAh}Ah  |  BMS Reported SoC: ${telemetry.bmsReportedSocPct}%  |  Peak Temp: ${Math.max(...telemetry.tempsC)}\u00B0C`,
    19,
    y + 19.5
  );

  // --- 3. Health Score & Official Warranty Verdict Card ---
  y = 73;
  const tierColors: [number, number, number] =
    diagnosis.tier === 'Healthy'
      ? [16, 185, 129]
      : diagnosis.tier === 'Needs Attention'
      ? [217, 119, 6]
      : [220, 38, 38];

  const tierBg: [number, number, number] =
    diagnosis.tier === 'Healthy'
      ? [236, 253, 245]
      : diagnosis.tier === 'Needs Attention'
      ? [255, 251, 235]
      : [254, 242, 242];

  doc.setFillColor(...tierBg);
  doc.setDrawColor(...tierColors);
  doc.roundedRect(14, y, 182, 34, 2.5, 2.5, 'FD');

  // Score Box on Left
  doc.setFillColor(...tierColors);
  doc.roundedRect(19, y + 4.5, 34, 25, 2, 2, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(22);
  doc.text(`${diagnosis.score}`, 36, y + 17, { align: 'center' });
  doc.setFontSize(8);
  doc.text('OUT OF 100', 36, y + 24, { align: 'center' });

  // Verdict Text on Right
  doc.setTextColor(...tierColors);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(9);
  doc.text(pdfSafe(diagnosis.warrantyAuditLabel), 58, y + 9);

  doc.setTextColor(15, 23, 42);
  doc.setFontSize(12);
  doc.text(pdfSafe(diagnosis.headlineVerdict), 58, y + 16);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.8);
  doc.setTextColor(51, 65, 85);
  const summaryLines = doc.splitTextToSize(pdfSafe(diagnosis.plainSummary), 133);
  doc.text(summaryLines, 58, y + 22);

  // --- 4. Deterministic Electrochemistry Rules Breakdown ---
  y = 114;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text('1. Electrochemistry Diagnostic Breakdown', 14, y);

  y += 4;
  const rows = [
    diagnosis.checks.imbalance,
    diagnosis.checks.voltageSag,
    diagnosis.checks.abuseAndThermal,
  ];

  rows.forEach((chk) => {
    doc.setFillColor(255, 255, 255);
    doc.setDrawColor(226, 232, 240);
    doc.roundedRect(14, y, 182, 16, 1.5, 1.5, 'FD');

    const badgeColor: [number, number, number] =
      chk.status === 'pass'
        ? [16, 185, 129]
        : chk.status === 'warn'
        ? [217, 119, 6]
        : [220, 38, 38];

    doc.setFillColor(...badgeColor);
    doc.roundedRect(17, y + 3, 16, 5.5, 1, 1, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(7.5);
    doc.text(chk.status.toUpperCase(), 25, y + 6.8, { align: 'center' });

    doc.setTextColor(15, 23, 42);
    doc.setFontSize(9.5);
    doc.text(pdfSafe(chk.label), 36, y + 6.8);

    doc.setFont('courier', 'bold');
    doc.setFontSize(9.5);
    doc.text(pdfSafe(chk.metricValue), 192, y + 6.8, { align: 'right' });

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.2);
    doc.setTextColor(71, 85, 105);
    const detailLine = doc.splitTextToSize(pdfSafe(chk.detail), 174);
    doc.text(detailLine[0] || '', 17, y + 13);

    y += 18.5;
  });

  // --- 5. Individual Cell Voltage Profile (Visual Bars) ---
  y += 3;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.setTextColor(15, 23, 42);
  doc.text(
    `2. Cell-by-Cell Millivolt Profile (${telemetry.cellVoltagesMv.length}S | Avg: ${diagnosis.avgCellMv} mV | Delta-V: ${diagnosis.deltaVMv} mV)`,
    14,
    y
  );

  y += 4;
  const cells = telemetry.cellVoltagesMv;
  const barBoxHeight = Math.max(28, cells.length * 6.2 + 6);
  doc.setFillColor(248, 250, 252);
  doc.setDrawColor(226, 232, 240);
  doc.roundedRect(14, y, 182, barBoxHeight, 2, 2, 'FD');

  let cy = y + 6;
  cells.forEach((mv, idx) => {
    const cellNum = idx + 1;
    const isWeak = cellNum === diagnosis.weakestCellIndex && diagnosis.deltaVMv >= 30;
    doc.setFont('courier', isWeak ? 'bold' : 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(isWeak ? 220 : 51, isWeak ? 38 : 65, isWeak ? 38 : 85);
    doc.text(`Cell #${cellNum}`, 18, cy);

    // Track background
    doc.setFillColor(226, 232, 240);
    doc.rect(36, cy - 3.2, 122, 3.8, 'F');

    // Fill bar
    const norm = Math.max(0.12, Math.min(1, (mv - 2850) / (3450 - 2850)));
    if (isWeak) {
      doc.setFillColor(220, 38, 38);
    } else if (diagnosis.deltaVMv < 30) {
      doc.setFillColor(16, 185, 129);
    } else {
      doc.setFillColor(14, 165, 233);
    }
    doc.rect(36, cy - 3.2, 122 * norm, 3.8, 'F');

    doc.text(
      `${mv} mV${isWeak ? ' [WEAK]' : ''}`,
      192,
      cy,
      { align: 'right' }
    );
    cy += 6;
  });

  y += barBoxHeight + 6;

  // --- 6. BMS Protection Counters & Recommended Action ---
  const pc = telemetry.protectionCounters;
  doc.setFillColor(255, 255, 255);
  doc.setDrawColor(203, 213, 225);
  doc.roundedRect(14, y, 182, 26, 2, 2, 'FD');

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('BMS Hardware Abuse Counters:', 18, y + 6);

  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(51, 65, 85);
  doc.text(
    `Cell UVP (Over-Discharge): ${pc.cellUndervoltage}  |  Pack UVP: ${pc.packUndervoltage}  |  Over-Temp (CHG/DSG): ${pc.chargeOvertemp + pc.dischargeOvertemp}  |  Sub-Zero Charge: ${pc.chargeUndertemp}  |  Short-Circuit: ${pc.shortCircuit}`,
    18,
    y + 11.5
  );

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8.5);
  doc.setTextColor(15, 23, 42);
  doc.text('Recommended Technician / Warranty Action:', 18, y + 17.5);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8.2);
  doc.setTextColor(51, 65, 85);
  const actionLines = doc.splitTextToSize(pdfSafe(diagnosis.technicianAction), 174);
  doc.text(actionLines.slice(0, 2), 18, y + 22);

  // --- 7. Footer ---
  doc.setDrawColor(226, 232, 240);
  doc.line(14, 282, 196, 282);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(7.5);
  doc.setTextColor(100, 116, 139);
  doc.text(
    `Issued by ${pdfSafe(brandName)} via CellProof Electrochemistry Engine (V1.0)  |  Deterministic LiFePO4 Audit`,
    14,
    287
  );
  doc.text(`Certificate ${certId}`, 196, 287, { align: 'right' });

  const cleanCompany = brandName.replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-|-$/g, '');
  doc.save(`${cleanCompany || 'CellProof'}-Battery-Certificate-${telemetry.packSerial}.pdf`);
}
