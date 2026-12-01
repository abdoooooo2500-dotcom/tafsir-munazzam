import { NextRequest, NextResponse } from 'next/server';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';
import { formatSurahTitle, cleanSurahBare } from '@/lib/quranData';

export const dynamic = 'force-dynamic';

const execAsync = promisify(exec);

function findBrowserBinary(): string | null {
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  const chromePath = 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe';
  const edgePath64 = 'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe';

  if (fs.existsSync(edgePath)) return edgePath;
  if (fs.existsSync(edgePath64)) return edgePath64;
  if (fs.existsSync(chromePath)) return chromePath;
  return null;
}

export async function POST(req: NextRequest) {
  try {
    const { title, surahName, rangeText, versesHtml, totalVerses } = await req.json();

    const displaySurahTitle = formatSurahTitle(surahName || '');
    const browserBinary = findBrowserBinary();

    // Prepare full standalone HTML for print
    const fullHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>${title || displaySurahTitle}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:ital,wght@0,400;0,700;1,400&family=Cairo:wght@400;600;700;800&display=swap" rel="stylesheet">
  <style>
    @page {
      size: A4 portrait;
      margin: 18mm 15mm 20mm 15mm;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    body {
      font-family: 'Cairo', sans-serif;
      color: #1f2937;
      background: #ffffff;
      line-height: 1.7;
      margin: 0;
      padding: 0;
      font-size: 13pt;
      direction: rtl;
    }
    .cover-page {
      page-break-after: always;
      break-after: page;
      min-height: 90vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      border: 3px double #064E3B;
      padding: 40px 25px;
      margin-bottom: 20px;
      background: #FCFBF8;
    }
    .cover-badge {
      display: inline-block;
      padding: 6px 18px;
      background-color: #064E3B;
      color: #FAF8F4;
      font-size: 12pt;
      font-weight: bold;
      border-radius: 9999px;
      margin-bottom: 24px;
    }
    .cover-title {
      font-size: 26pt;
      font-weight: 800;
      color: #064E3B;
      margin: 0 0 10px 0;
    }
    .cover-subtitle {
      font-size: 18pt;
      color: #B45309;
      font-weight: 700;
      margin-bottom: 30px;
    }
    .cover-meta {
      font-size: 13pt;
      color: #4b5563;
      margin-bottom: 40px;
    }
    .cover-references {
      max-width: 500px;
      border-top: 1px solid #d1d5db;
      border-bottom: 1px solid #d1d5db;
      padding: 16px 20px;
      margin-bottom: 30px;
      font-size: 11pt;
      text-align: right;
    }
    .cover-references h4 {
      margin: 0 0 10px 0;
      color: #064E3B;
      font-size: 12pt;
    }
    .cover-references ul {
      margin: 0;
      padding-right: 20px;
      line-height: 1.8;
      color: #374151;
    }
    .cover-notice {
      font-size: 10pt;
      color: #6b7280;
      background-color: #f3f4f6;
      padding: 10px 20px;
      border-radius: 8px;
      border: 1px solid #e5e7eb;
      max-width: 550px;
    }
    .ayah-card {
      break-inside: avoid;
      page-break-inside: avoid;
      border: 1.5px solid #d1d5db;
      border-radius: 12px;
      padding: 20px;
      margin-bottom: 24px;
      background: #ffffff;
    }
    .ayah-header {
      border-bottom: 2px solid #064E3B;
      padding-bottom: 12px;
      margin-bottom: 16px;
    }
    .ayah-tag {
      font-size: 12pt;
      font-weight: 700;
      color: #064E3B;
      margin-bottom: 8px;
    }
    .ayah-text {
      font-family: 'Amiri', serif;
      font-size: 20pt;
      line-height: 2.1;
      color: #064E3B;
      text-align: justify;
      margin: 8px 0;
    }
    .section-block {
      break-inside: avoid;
      page-break-inside: avoid;
      margin-bottom: 14px;
      padding: 10px 14px;
      border-radius: 8px;
      background: #FAF8F4;
      border-right: 4px solid #064E3B;
    }
    .section-block.sec-asbab {
      border-right-color: #B45309;
      background: #FFFBEB;
    }
    .section-block.sec-ammiya {
      border-right-color: #047857;
      background: #ECFDF5;
    }
    .section-title {
      font-size: 12pt;
      font-weight: 700;
      color: #111827;
      margin: 0 0 6px 0;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .section-content {
      font-size: 11.5pt;
      color: #374151;
      line-height: 1.75;
      margin: 0;
      white-space: pre-wrap;
    }
    .footer-stamp {
      text-align: center;
      font-size: 9pt;
      color: #9ca3af;
      margin-top: 30px;
      border-top: 1px solid #e5e7eb;
      padding-top: 8px;
    }
  </style>
</head>
<body>
  <div class="cover-page">
    <div class="cover-badge">مشروع التفسير المنظّم للقرآن الكريم</div>
    <h1 class="cover-title">${displaySurahTitle}</h1>
    <div class="cover-subtitle">${rangeText || ''}</div>
    <div class="cover-meta">إجمالي الآيات: ${totalVerses || ''} آية | الترتيب الخماسي الموثّق</div>
    
    <div class="cover-references">
      <h4>المراجع الخمسة المعتمدة من أمهات كتب التراث:</h4>
      <ul>
        <li><strong>أسباب النزول</strong> — للإمام الواحدي النيسابوري.</li>
        <li><strong>الصحيح المسند من أسباب النزول</strong> — للشيخ مقبل بن هادي الوادعي.</li>
        <li><strong>جامع البيان عن تأويل آي القرآن</strong> — للإمام ابن جرير الطبري.</li>
        <li><strong>التفسير الميسر</strong> — مجمع الملك فهد لطباعة المصحف الشريف.</li>
        <li><strong>السراج في بيان غريب القرآن</strong> — د. محمد بن عبد العزيز الخضيري.</li>
      </ul>
    </div>

    <div class="cover-notice">
      تنبيه: تم إعداد هذا التفسير بالاعتماد الحصري على النصوص المرجعية الواردة في الكتب أعلاه، مع الشرح العامي السينمائي في ختام كل آية لتقريب المعنى العملي والنفسي. يُرجى مراجعة العلماء الثقات عند الحاجة للفتوى أو الأحكام الفقهية.
    </div>
  </div>

  <div class="content-pages">
    ${versesHtml}
  </div>

  <div class="footer-stamp">
    منصة التفسير المنظّم — طُبعت هذه النسخة وفق معايير الطباعة العربية A4
  </div>
</body>
</html>`;

    if (!browserBinary) {
      // If no local headless browser is available, return the HTML with instruction to print
      return new NextResponse(fullHtml, {
        headers: {
          'Content-Type': 'text/html; charset=utf-8',
        },
      });
    }

    // Generate PDF via Headless Edge/Chrome
    const tempDir = os.tmpdir();
    const tempId = `tafsir_${Date.now()}_${Math.random().toString(36).substring(7)}`;
    const tempHtmlPath = path.join(tempDir, `${tempId}.html`);
    const tempPdfPath = path.join(tempDir, `${tempId}.pdf`);

    fs.writeFileSync(tempHtmlPath, fullHtml, 'utf-8');

    const cmd = `"${browserBinary}" --headless --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${tempPdfPath}" "${tempHtmlPath}"`;
    await execAsync(cmd);

    if (!fs.existsSync(tempPdfPath)) {
      throw new Error('فشل توليد ملف الـ PDF عبر المتصفح الافتراضي');
    }

    const pdfBuffer = fs.readFileSync(tempPdfPath);

    // Clean up temp files
    try {
      fs.unlinkSync(tempHtmlPath);
      fs.unlinkSync(tempPdfPath);
    } catch {}

    const safeFilename = encodeURIComponent(`تفسير_${cleanSurahBare(surahName || 'القرآن')}.pdf`);

    return new NextResponse(pdfBuffer, {
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `attachment; filename*=UTF-8''${safeFilename}`,
      },
    });
  } catch (error: any) {
    console.error('PDF Generation Error:', error);
    return NextResponse.json({ error: error.message || 'فشل توليد ملف الـ PDF' }, { status: 500 });
  }
}
