import { jsPDF } from 'jspdf';
import { getComplianceRule } from './agent';
import type { HarvestLot, ProcessedBatch, PurchaseOrder } from './types';

export function buildExportPackPdfBase64(
  po: PurchaseOrder,
  batches: ProcessedBatch[],
  lots: HarvestLot[]
): string {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const rule = getComplianceRule(po.destinationCountry);
  let y = 48;

  const ensureSpace = (needed = 24) => {
    if (y + needed > 780) {
      doc.addPage();
      y = 48;
    }
  };

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text('NusaExport — Dokumen Purchase Order & Paket Ekspor', 44, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(90, 90, 90);
  doc.text(
    `Nomor PO: ${po.poNumber}  |  Kanal: ${po.orderChannel}${po.orderType === 'SAMPLE' ? ' (SAMPEL)' : ''}  |  Status: ${po.status}  |  HS Code: ${po.hsCode}`,
    44,
    y
  );
  y += 18;

  doc.setDrawColor(220, 216, 208);
  doc.line(44, y, 550, y);
  y += 18;

  doc.setTextColor(28, 27, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('1. Ringkasan Pesanan & Logistik', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const lb = po.logisticsBreakdown;
  const summaryLines = [
    `Pengekspor / Pembeli: ${po.exporterName} -> ${po.buyerName}`,
    `Tujuan: ${rule.countryName} (${lb?.destinationPort || rule.destPort})`,
    `Komoditas: ${po.variety} — ${po.allocatedKg.toLocaleString('id-ID')} kg (${po.allocations.length} petani/koperasi)`,
    `Ketentuan: ${po.incoterms}  |  Harga Rata-rata: USD ${po.unitPriceUsd.toFixed(2)}/kg  |  Kurs: IDR ${po.fxRateIdr.toLocaleString('id-ID')}`,
    `Total Nilai: USD ${po.totalUsd.toLocaleString('en-US')}  (IDR ${po.totalIdr.toLocaleString('id-ID')})`,
    `Skema Tarif: ${lb?.tariffScheme || rule.tariffScheme}`,
    `Kepatuhan: ${po.complianceStatus}  |  Proteksi Transfer: ${po.paymentStatus || po.escrowStatus || 'UNPAID'}  |  Pengiriman: ${po.shipmentStage || 'PENDING'}`,
    ...(po.buyerNote ? [`Catatan Pembeli: ${po.buyerNote}`] : []),
  ];
  for (const line of summaryLines) {
    ensureSpace(16);
    doc.text(line, 44, y);
    y += 14;
  }

  if (po.shippingAddress) {
    const a = po.shippingAddress;
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.text('Alamat Pengiriman Tujuan:', 44, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.text(`${a.recipientName} (${a.phone})`, 52, y);
    y += 13;
    doc.text(
      `${a.streetAddress}${a.district ? `, ${a.district}` : ''}, ${a.city}${a.province ? `, ${a.province}` : ''} ${a.postalCode} — ${rule.countryName}`,
      52,
      y
    );
    y += 14;
  }

  if (po.logisticsBreakdown) {
    const lb = po.logisticsBreakdown;
    y += 8;
    ensureSpace(64);
    doc.setFont('helvetica', 'bold');
    doc.text('Rincian Biaya Agen Logistik & Tarif:', 44, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    const costLines = [
      `Rute: ${lb.originPort} -> ${lb.destinationPort} (${lb.shippingMode}, ETA ${lb.etaDays} hari)${lb.distanceKm ? ` · ${lb.distanceKm.toLocaleString('id-ID')} km` : ''}`,
      `Subtotal Kopi: USD ${lb.subtotalCoffeeUsd.toFixed(2)}  |  Freight: USD ${lb.freightUsd.toFixed(2)}  |  Last-Mile: USD ${(lb.lastMileUsd ?? 0).toFixed(2)}`,
      `Handling: USD ${lb.exportHandlingUsd.toFixed(2)}  |  Asuransi: USD ${lb.insuranceUsd.toFixed(2)}  |  Bea: USD ${lb.importDutyUsd.toFixed(2)}  |  Pajak: USD ${lb.vatUsd.toFixed(2)}`,
      `Estimasi Total Landed: USD ${lb.estimatedLandedUsd.toFixed(2)}  |  Sumber: ${lb.estimationSource || 'standar'}`,
    ];
    for (const cl of costLines) {
      ensureSpace(15);
      doc.text(cl, 52, y);
      y += 13;
    }
  }

  y += 10;
  ensureSpace(28);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('2. Alokasi Petani / Koperasi & Keterlacakan EUDR', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9);
  for (const alloc of po.allocations) {
    ensureSpace(32);
    doc.text(
      `Mitra: ${alloc.supplierName} | Batch ${alloc.batchCode} | ${alloc.allocatedKg} kg @ USD ${alloc.unitPriceUsd.toFixed(2)}/kg | Gate 2: ${alloc.approvedAt ? 'DISETUJUI' : 'MENUNGGU'}`,
      44,
      y
    );
    y += 14;
    const batch = batches.find((b) => b.id === alloc.batchId);
    if (batch) {
      for (const link of batch.links) {
        const lot = lots.find((l) => l.id === link.harvestLotId);
        if (!lot) continue;
        ensureSpace(16);
        doc.text(
          `   -> ${lot.code} | ${lot.farmerName} (${lot.region}) | GPS ${lot.latitude}, ${lot.longitude} | EUDR: ${lot.eudrVerified ? 'YA' : 'BELUM'}`,
          44,
          y
        );
        y += 13;
      }
    }
    y += 5;
  }

  y += 8;
  ensureSpace(32);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('3. Dokumen Ekspor Wajib & Integritas Data', 44, y);
  y += 15;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  for (const d of po.requiredDocs) {
    ensureSpace(15);
    doc.text(`- ${d}`, 52, y);
    y += 13;
  }

  y += 10;
  ensureSpace(48);
  doc.text(`Persetujuan Gate 1 (Pembeli/Pengekspor): ${po.exporterApprovedAt || 'Menunggu'}`, 44, y);
  y += 13;
  doc.text(`Persetujuan Gate 2 (Petani/Koperasi): ${po.allSuppliersApprovedAt || 'Menunggu'}`, 44, y);
  y += 13;
  doc.text(`Hash SHA-256: ${po.sha256Hash || 'Menunggu'}`, 44, y);
  y += 14;

  if (po.shipmentMeta && (po.shipmentMeta.trackingNumber || po.shipmentMeta.vesselName || po.shipmentMeta.containerNumber)) {
    ensureSpace(40);
    doc.setFont('helvetica', 'bold');
    doc.text('Detail Pengapalan (B/L / AWB):', 44, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.text(
      `B/L / AWB: ${po.shipmentMeta.trackingNumber || '-'}  |  Kapal/Kurir: ${po.shipmentMeta.vesselName || '-'}  |  Kontainer: ${po.shipmentMeta.containerNumber || '-'}`,
      52,
      y
    );
    y += 14;
  }

  if (po.auditEvents && po.auditEvents.length > 0) {
    ensureSpace(44);
    y += 6;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('4. Riwayat Audit Lintas Peran', 44, y);
    y += 14;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    for (const ev of po.auditEvents) {
      ensureSpace(14);
      doc.text(`${ev.at.slice(0, 16).replace('T', ' ')} | ${ev.event} | ${ev.actor} (${ev.role}): ${ev.detail.slice(0, 95)}`, 44, y);
      y += 12;
    }
  }

  return doc.output('datauristring').split(',')[1];
}
