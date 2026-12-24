import { jsPDF } from 'jspdf';
import { COMPLIANCE_RULES } from './agent';
import type { HarvestLot, ProcessedBatch, PurchaseOrder } from './types';

export function buildExportPackPdfBase64(
  po: PurchaseOrder,
  batches: ProcessedBatch[],
  lots: HarvestLot[]
): string {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const rule = COMPLIANCE_RULES[po.destinationCountry];
  let y = 48;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('NusaExport — Multi-Supplier Purchase Order & Export Pack', 44, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(90, 90, 90);
  doc.text(`PO: ${po.poNumber}  |  Status: ${po.status}  |  HS Code: ${po.hsCode}`, 44, y);
  y += 20;

  doc.setDrawColor(220, 216, 208);
  doc.line(44, y, 550, y);
  y += 18;

  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Order Summary', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const summaryLines = [
    `Exporter: ${po.exporterName}`,
    `Buyer: ${po.buyerName} (${rule.countryName})`,
    `Commodity: ${po.variety} — ${po.allocatedKg.toLocaleString('id-ID')} kg (${po.allocations.length} supplier)`,
    `Terms: ${po.incoterms}  |  Weighted Price: USD ${po.unitPriceUsd.toFixed(2)}/kg  |  FX: IDR ${po.fxRateIdr.toLocaleString('id-ID')}`,
    `Total Value: USD ${po.totalUsd.toLocaleString('en-US')}  (IDR ${po.totalIdr.toLocaleString('id-ID')})`,
    `Compliance: ${po.complianceStatus}`,
  ];
  for (const line of summaryLines) {
    doc.text(line, 44, y);
    y += 14;
  }

  y += 10;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Multi-Supplier Allocations & Farmer Traceability', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const alloc of po.allocations) {
    const batch = batches.find((b) => b.id === alloc.batchId);
    doc.text(
      `Supplier: ${alloc.supplierName} | Batch ${alloc.batchCode} | ${alloc.allocatedKg} kg @ USD ${alloc.unitPriceUsd.toFixed(2)}/kg | Gate 2: ${alloc.approvedAt ? 'APPROVED' : 'PENDING'}`,
      44,
      y
    );
    y += 14;
    if (batch) {
      for (const link of batch.links) {
        const lot = lots.find((l) => l.id === link.harvestLotId);
        if (!lot) continue;
        doc.text(
          `   -> ${lot.code} | ${lot.farmerName} (${lot.region}) | GPS ${lot.latitude}, ${lot.longitude} | EUDR: ${lot.eudrVerified ? 'YES' : 'NO'}`,
          44,
          y
        );
        y += 13;
      }
    }
    y += 4;
  }

  y += 8;
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Mandatory Export Documents & Integrity', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const d of po.requiredDocs) {
    doc.text(`- ${d}`, 52, y);
    y += 13;
  }
  y += 8;
  doc.text(`Gate 1 (Exporter): ${po.exporterApprovedAt || 'Pending'}`, 44, y);
  y += 13;
  doc.text(`Gate 2 (All Suppliers): ${po.allSuppliersApprovedAt || 'Pending'}`, 44, y);
  y += 13;
  doc.text(`SHA-256 Digest: ${po.sha256Hash || 'Pending'}`, 44, y);

  return doc.output('datauristring').split(',')[1];
}
