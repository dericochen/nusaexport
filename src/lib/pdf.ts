import { jsPDF } from 'jspdf';
import { HarvestLot, ProcessedBatch, PurchaseOrder } from './types';
import { COMPLIANCE_RULES } from './agent';

export function buildExportPackPdfBase64(
  po: PurchaseOrder,
  batches: ProcessedBatch[],
  lots: HarvestLot[]
): string {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const rule = COMPLIANCE_RULES[po.destinationCountry];
  let y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(18);
  doc.text('NusaExport — Purchase Order & Export Pack', 44, y);
  y += 22;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(`PO Number: ${po.poNumber}   |   Status: ${po.status}   |   HS Code: ${po.hsCode}`, 44, y);
  y += 24;

  doc.setDrawColor(220, 216, 208);
  doc.line(44, y, 550, y);
  y += 20;

  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Order Summary', 44, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  const summaryLines = [
    `Exporter: ${po.exporterName}`,
    `Buyer: ${po.buyerName} (${rule.countryName})`,
    `Variety / Volume: ${po.variety} — ${po.allocatedKg.toLocaleString('id-ID')} kg`,
    `Terms: ${po.incoterms}  |  Unit Price: USD ${po.unitPriceUsd.toFixed(2)}/kg  |  FX: IDR ${po.fxRateIdr.toLocaleString('id-ID')}`,
    `Total Value: USD ${po.totalUsd.toLocaleString('en-US')}  (IDR ${po.totalIdr.toLocaleString('id-ID')})`,
    `Compliance: ${po.complianceStatus}`,
  ];
  for (const line of summaryLines) {
    doc.text(line, 44, y);
    y += 15;
  }

  y += 12;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Traceability Chain (Farmer -> Processor)', 44, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const b of batches) {
    doc.text(`Batch ${b.code} · ${b.processorName} · ${b.processMethod} · Cupping ${b.cuppingScore} · ${b.readyKg} kg`, 44, y);
    y += 14;
    for (const link of b.links) {
      const lot = lots.find((l) => l.id === link.harvestLotId);
      if (!lot) continue;
      doc.text(
        `   -> ${lot.code} | ${lot.farmerName} (${lot.cooperative}) | GPS ${lot.latitude}, ${lot.longitude} | EUDR: ${lot.eudrVerified ? 'YES' : 'NO'}`,
        44,
        y
      );
      y += 13;
    }
    y += 4;
  }

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Mandatory Export Documents', 44, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const d of po.requiredDocs) {
    doc.text(`- ${d}`, 52, y);
    y += 13;
  }

  y += 14;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('4. Human-in-the-Loop Approvals & Integrity', 44, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`Gate 1 (Exporter): ${po.exporterApprovedAt || 'Pending'}`, 44, y);
  y += 14;
  doc.text(`Gate 2 (Processor): ${po.processorApprovedAt || 'Pending'}`, 44, y);
  y += 14;
  doc.text(`SHA-256 Digest: ${po.sha256Hash || 'Pending finalization'}`, 44, y);

  return doc.output('datauristring').split(',')[1];
}
