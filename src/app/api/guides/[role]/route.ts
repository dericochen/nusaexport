import fs from 'fs';
import path from 'path';
import { jsPDF } from 'jspdf';
import { NextResponse } from 'next/server';
import { BUYER_GUIDE_STEPS, SELLER_GUIDE_STEPS } from '@/lib/guides-data';

export const dynamic = 'force-dynamic';

function loadGuideImageBase64(publicRelativePath: string): string | null {
  try {
    const cleanRel = publicRelativePath.replace(/^\/+/, '');
    const fullPath = path.join(process.cwd(), 'public', cleanRel);
    if (!fs.existsSync(fullPath)) return null;
    const buf = fs.readFileSync(fullPath);
    return `data:image/jpeg;base64,${buf.toString('base64')}`;
  } catch {
    return null;
  }
}

export async function GET(
  req: Request,
  context: { params: Promise<{ role: string }> }
) {
  const { role } = await context.params;
  const norm = role.toLowerCase();
  if (norm !== 'buyer' && norm !== 'seller') {
    return NextResponse.json({ error: 'Panduan hanya tersedia untuk akun buyer atau seller.' }, { status: 400 });
  }
  const en = new URL(req.url).searchParams.get('lang') === 'en';
  const isSeller = norm === 'seller';
  const steps = isSeller ? SELLER_GUIDE_STEPS : BUYER_GUIDE_STEPS;

  const doc = new jsPDF({ orientation: 'portrait', unit: 'mm', format: 'a4' });
  const title = isSeller
    ? en
      ? 'NusaExport Visual Guide — SELLER Account'
      : 'Panduan Bergambar Akun PENJUAL (Seller)'
    : en
    ? 'NusaExport Visual Guide — BUYER Account'
    : 'Panduan Bergambar Akun PEMBELI (Buyer)';
  const filename = isSeller
    ? 'Panduan_Bergambar_Seller_NusaExport.pdf'
    : 'Panduan_Bergambar_Buyer_NusaExport.pdf';

  steps.forEach((step, idx) => {
    if (idx > 0) doc.addPage();

    // Deep roast top banner on every page
    doc.setFillColor(35, 20, 12);
    doc.rect(0, 0, 210, 28, 'F');
    doc.setTextColor(240, 198, 116);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(14);
    doc.text('NusaExport', 14, 12);
    doc.setTextColor(255, 253, 248);
    doc.setFontSize(10.5);
    doc.text(title, 14, 19.5);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(213, 191, 163);
    doc.text(
      `${en ? 'Step' : 'Langkah'} ${step.step} / ${steps.length}  ·  https://nusaexport.vercel.app`,
      14,
      24.8
    );

    // Step Title & Plain-language Intro
    const heading = `${en ? 'Step' : 'Langkah'} ${step.step}: ${en ? step.headingEn : step.headingId}`;
    doc.setTextColor(28, 16, 9);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(13);
    doc.text(heading, 14, 38);

    doc.setTextColor(80, 62, 48);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    const introLines = doc.splitTextToSize(en ? step.summaryEn : step.summaryId, 182);
    doc.text(introLines, 14, 44.5);

    // Real Arrow-Annotated Screenshot (16:9 ratio: 182mm x 102.4mm)
    const imgTop = 58;
    const imgW = 182;
    const imgH = 102.4;
    const dataUri = loadGuideImageBase64(step.imagePath);

    doc.setDrawColor(185, 50, 34);
    doc.setLineWidth(0.6);
    doc.roundedRect(13.5, imgTop - 0.5, imgW + 1, imgH + 1, 2, 2, 'S');
    if (dataUri) {
      doc.addImage(dataUri, 'JPEG', 14, imgTop, imgW, imgH, undefined, 'FAST');
    } else {
      doc.setFillColor(246, 239, 229);
      doc.rect(14, imgTop, imgW, imgH, 'F');
      doc.setTextColor(120, 90, 65);
      doc.text('Screenshot preview unavailable', 80, imgTop + 50);
    }

    // Legend explaining each red numbered arrow on the screenshot
    let y = imgTop + imgH + 9;
    doc.setTextColor(185, 50, 34);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(10);
    doc.text(
      en
        ? 'Explanation of Numbered Red Arrows Above:'
        : 'Penjelasan Setiap Panah Merah Bernomor di Atas:',
      14,
      y
    );
    y += 5;

    for (const c of step.callouts) {
      doc.setFillColor(250, 245, 237);
      doc.setDrawColor(222, 205, 184);
      doc.setLineWidth(0.35);
      doc.roundedRect(14, y, 182, 29, 2.5, 2.5, 'FD');

      // Red circle number badge matching the screenshot arrows
      doc.setFillColor(185, 50, 34);
      doc.circle(21.5, y + 8, 4.2, 'F');
      doc.setTextColor(255, 255, 255);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(9.5);
      doc.text(String(c.num), 21.5, y + 9.2, { align: 'center' });

      doc.setTextColor(28, 16, 9);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(10);
      doc.text(en ? c.titleEn : c.titleId, 29, y + 9);

      doc.setTextColor(75, 58, 46);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.8);
      const descLines = doc.splitTextToSize(en ? c.descEn : c.descId, 162);
      doc.text(descLines, 29, y + 15);
      y += 32.5;
    }

    // Footer
    doc.setFontSize(8);
    doc.setTextColor(130, 110, 95);
    doc.text(
      `${en ? 'NusaExport Beginner Visual Guide' : 'Panduan Visual Pemula NusaExport'} · ${en ? 'Page' : 'Halaman'} ${idx + 1}/${steps.length}`,
      14,
      289
    );
  });

  const arrayBuffer = doc.output('arraybuffer');
  return new NextResponse(new Uint8Array(arrayBuffer), {
    status: 200,
    headers: {
      'Content-Type': 'application/pdf',
      'Content-Disposition': `attachment; filename="${filename}"`,
      'Cache-Control': 'no-store',
    },
  });
}
