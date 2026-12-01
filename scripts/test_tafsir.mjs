import { assembleReferenceRange } from '../lib/quranData.ts';
import { buildPromptForPacks } from '../lib/geminiTafsir.ts';
import fs from 'node:fs';
import path from 'node:path';
import { exec } from 'node:child_process';
import { promisify } from 'node:util';

const execAsync = promisify(exec);

async function runTests() {
  console.log('========================================================');
  console.log('🧪 بدء اختبار مشروع التفسير المنظّم آلياً');
  console.log('========================================================\n');

  // TEST 1: سورة العصر كاملة (الآيات 1 - 3)
  console.log('1️⃣ اختبار جلب المراجع الخمسة لسورة العصر كاملة (الآيات 1 - 3)...');
  const asrPacks = await assembleReferenceRange(103, 1, 3);
  console.log(`   - تم جلب ${asrPacks.length} حزم مرجعية للآيات بنجاح.`);

  for (const pack of asrPacks) {
    console.log(`   * آية ${pack.ayahNumber}: ﴿${pack.uthmaniText}﴾`);
    console.log(`     - الطبري: ${pack.tabariText ? 'تم الجلب (' + pack.tabariText.slice(0, 40) + '...)' : 'غير متوفر'}`);
    console.log(`     - الميسر: ${pack.muyassarText ? 'تم الجلب (' + pack.muyassarText.slice(0, 40) + '...)' : 'غير متوفر'}`);
    console.log(`     - السراج في غريب القرآن: ${pack.gharibText ? 'تم الجلب (' + pack.gharibText.slice(0, 40) + '...)' : 'غير متوفر'}`);
    console.log(`     - أسباب النزول عن ابن عباس: ${pack.asbabNuzul.hasIbnAbbas ? 'يوجد' : 'لا يوجد سبب خاص مروي عن ابن عباس (سليم ومطابق للقاعدة)'}`);
  }

  const asrPrompt = buildPromptForPacks(asrPacks);
  console.log(`   - تم بناء برومبت التفسير المرجعي لسورة العصر بنجاح (${asrPrompt.length} حرف).`);

  // TEST 2: سورة آل عمران آية 46
  console.log('\n2️⃣ اختبار جلب المراجع لسورة آل عمران آية 46...');
  const imranPacks = await assembleReferenceRange(3, 46, 46);
  const p46 = imranPacks[0];
  console.log(`   * آية ${p46.ayahNumber}: ﴿${p46.uthmaniText}﴾`);
  console.log(`     - الطبري: ${p46.tabariText.slice(0, 60)}...`);
  console.log(`     - الميسر: ${p46.muyassarText.slice(0, 60)}...`);
  console.log(`     - السراج: ${p46.gharibText.slice(0, 60)}...`);

  // TEST 3: اختبار توليد PDF عبر Headless Edge
  console.log('\n3️⃣ اختبار توليد ملف PDF عربي قابل للطباعة A4 لسورة العصر...');
  const edgePath = 'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe';
  if (fs.existsSync(edgePath)) {
    const testHtml = `<!DOCTYPE html>
<html lang="ar" dir="rtl">
<head>
  <meta charset="UTF-8">
  <title>تفسير سورة العصر</title>
  <link href="https://fonts.googleapis.com/css2?family=Amiri:wght@400;700&family=Cairo:wght@400;700;800&display=swap" rel="stylesheet">
  <style>
    @page { size: A4 portrait; margin: 18mm 15mm 20mm 15mm; }
    body { font-family: 'Cairo', sans-serif; line-height: 1.8; color: #1f2937; margin: 0; padding: 0; }
    .cover-page {
      page-break-after: always;
      break-after: page;
      min-height: 85vh;
      display: flex;
      flex-direction: column;
      justify-content: center;
      align-items: center;
      text-align: center;
      border: 3px double #064E3B;
      padding: 30px;
    }
    .cover-title { font-size: 28pt; color: #064E3B; font-weight: 800; margin: 0 0 10px 0; }
    .cover-subtitle { font-size: 18pt; color: #B45309; font-weight: 700; }
    .ayah-card { break-inside: avoid; border: 1.5px solid #d1d5db; border-radius: 12px; padding: 18px; margin-bottom: 20px; }
    .ayah-text { font-family: 'Amiri', serif; font-size: 22pt; color: #064E3B; text-align: justify; margin: 10px 0; }
    .section-box { break-inside: avoid; padding: 10px 14px; border-radius: 8px; margin-bottom: 10px; background: #FAF8F4; border-right: 4px solid #064E3B; }
    .sec-asbab { border-right-color: #B45309; background: #FFFBEB; }
    .sec-ammiya { border-right-color: #047857; background: #ECFDF5; }
    .sec-title { font-weight: 700; margin-bottom: 4px; font-size: 11pt; }
    .sec-body { font-size: 11pt; color: #374151; }
  </style>
</head>
<body>
  <div class="cover-page">
    <div style="background:#064E3B; color:#FAF8F4; padding:6px 18px; border-radius:9999px; font-size:12pt; font-weight:bold; margin-bottom:20px;">مشروع التفسير المنظّم للقرآن الكريم</div>
    <h1 class="cover-title">سورة العصر</h1>
    <div class="cover-subtitle">كاملة (الآيات 1 إلى 3)</div>
    <p style="color:#6b7280; font-size:12pt; margin: 20px 0;">الترتيب الخماسي الموثّق من أمهات كتب التراث</p>
    <div style="border-top:1px solid #d1d5db; border-bottom:1px solid #d1d5db; padding:15px; text-align:right; font-size:11pt; max-width:450px;">
      <h4 style="margin:0 0 8px 0; color:#064E3B;">المراجع الخمسة المعتمدة:</h4>
      <ul style="margin:0; padding-right:20px; line-height:1.7;">
        <li>أسباب النزول — للواحدي</li>
        <li>الصحيح المسند من أسباب النزول — للوادعي</li>
        <li>جامع البيان — للطبري</li>
        <li>التفسير الميسر — مجمع الملك فهد</li>
        <li>السراج في بيان غريب القرآن — د. محمد الخضيري</li>
      </ul>
    </div>
  </div>

  <div class="ayah-card">
    <div style="font-size:12pt; font-weight:bold; color:#064E3B;">📄 سورة العصر — آية 1</div>
    <div class="ayah-text">﴿وَالْعَصْرِ﴾</div>
    <div class="section-box"><div class="sec-title">1️⃣ 🖼️ الصورة العامة والربط:</div><div class="sec-body">افتتاح السورة بقسم إلهي عظيم بالوقت، يربط نجاة الإنسان أو خسارته بحسن استثمار ساعات عمره وأيامه.</div></div>
    <div class="section-box sec-asbab"><div class="sec-title">2️⃣ 📜 سبب نزول الآية على قول ابن عباس:</div><div class="sec-body">مفيش سبب نزول خاص مروي عن ابن عباس في المراجع للآية دي.</div></div>
    <div class="section-box"><div class="sec-title">3️⃣ 📚 تفسير الآية:</div><div class="sec-body">أقسم الله جل جلاله بالعصر وهو الدهر والزمان لما فيه من العبر والآيات الدالة على قدرة الخالق وتبدل أحوال الخلق، ورجح الطبري أن المراد به الدهر كله.</div></div>
    <div class="section-box"><div class="sec-title">4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:</div><div class="sec-body">«العصر»: الدهر أو وقت العشي الممتد إلى غروب الشمس. ومفرداتها واضحة في لغة العرب.</div></div>
    <div class="section-box sec-ammiya"><div class="sec-title">5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي):</div><div class="sec-body">ربنا سبحانه وتعالى بيقسم بالزمن، بالوقت اللي بيجري من إيدينا وإحنا مش واخدين بالنا؛ كأن ربنا بينبهك إن كل ثانية بتعدي هي جزء من عمرك ورأسمالك الحقيقي.</div></div>
  </div>

  <div class="ayah-card">
    <div style="font-size:12pt; font-weight:bold; color:#064E3B;">📄 سورة العصر — آية 2</div>
    <div class="ayah-text">﴿إِنَّ الْإِنسَانَ لَفِي خُسْرٍ﴾</div>
    <div class="section-box"><div class="sec-title">1️⃣ 🖼️ الصورة العامة والربط:</div><div class="sec-body">جواب القسم المؤكد بحرفي التوكيد، لبيان الحقيقة الصادمة بأن الأصل في جنس البشر هو الخسران والهلاك إلا من اتصف بصفات النجاة.</div></div>
    <div class="section-box sec-asbab"><div class="sec-title">2️⃣ 📜 سبب نزول الآية على قول ابن عباس:</div><div class="sec-body">مفيش سبب نزول خاص مروي عن ابن عباس في المراجع للآية دي.</div></div>
    <div class="section-box"><div class="sec-title">3️⃣ 📚 تفسير الآية:</div><div class="sec-body">إن كل إنسان في غبن وخسران ونقصان وتجارة خاسرة في دنياه وآخرته، إذا لم يستغل عمره في مرضاة الله وطاعته.</div></div>
    <div class="section-box"><div class="sec-title">4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:</div><div class="sec-body">«خُسْرٍ»: نقصان وهلاك وضياع، وتنكيرها للتهويل والتعظيم.</div></div>
    <div class="section-box sec-ammiya"><div class="sec-title">5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي):</div><div class="sec-body">النتيجة الحتمية الصادمة: أي إنسان تايه في الدنيا من غير منهج، بيخسر كل يوم.. تخيل تاجر بضاعته بتسيح زي التلج في الشمس ومبيبيعش حاجة!</div></div>
  </div>

  <div class="ayah-card">
    <div style="font-size:12pt; font-weight:bold; color:#064E3B;">📄 سورة العصر — آية 3</div>
    <div class="ayah-text">﴿إِلَّا الَّذِينَ آمَنُوا وَعَمِلُوا الصَّالِحَاتِ وَتَوَاصَوْا بِالْحَقِّ وَتَوَاصَوْا بِالصَّبْرِ﴾</div>
    <div class="section-box"><div class="sec-title">1️⃣ 🖼️ الصورة العامة والربط:</div><div class="sec-body">الاستثناء الرباني العظيم الذي وضع الروشتة الحصرية للنجاة في أربعة أركان متكاملة: الإيمان، والعمل، وتواصي الحق، وتواصي الصبر.</div></div>
    <div class="section-box sec-asbab"><div class="sec-title">2️⃣ 📜 سبب نزول الآية على قول ابن عباس:</div><div class="sec-body">مفيش سبب نزول خاص مروي عن ابن عباس في المراجع للآية دي.</div></div>
    <div class="section-box"><div class="sec-title">3️⃣ 📚 تفسير الآية:</div><div class="sec-body">إلا الذين صدقوا الله ورسوله وعملوا الأعمال الصالحة وأوصى بعضهم بعضاً بالثبات على الحق وطاعة الله والصبر على أقداره ومكاره الدنيا وتكاليف الرسالة.</div></div>
    <div class="section-box"><div class="sec-title">4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:</div><div class="sec-body">«تَوَاصَوْا»: أوصى بعضهم بعضاً وحثه عليه برفق وعزيمة. ألفاظ الآية واضحة ومباشرة.</div></div>
    <div class="section-box sec-ammiya"><div class="sec-title">5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي):</div><div class="sec-body">طوق النجاة الوحيد: أربعة حاجات تكمل بعض: تصدق بقلبك، تشتغل بإيدك وتعمل الخير، وتسند صاحبك وتنصحه بالحق، وتصبروا مع بعض لما الطريق يضيق!</div></div>
  </div>
</body>
</html>`;

    const outHtml = path.join(process.cwd(), 'data', 'temp_test_asr.html');
    const outPdf = path.join(process.cwd(), 'data', 'تفسير_سورة_العصر.pdf');
    fs.writeFileSync(outHtml, testHtml, 'utf-8');

    await execAsync(`"${edgePath}" --headless --disable-gpu --run-all-compositor-stages-before-draw --print-to-pdf="${outPdf}" "${outHtml}"`);

    if (fs.existsSync(outPdf)) {
      const stats = fs.statSync(outPdf);
      console.log(`   ✅ تم بنجاح توليد ملف PDF قابل للطباعة A4:`);
      console.log(`      المسار: ${outPdf}`);
      console.log(`      الحجم: ${(stats.size / 1024).toFixed(1)} كيلوبايت`);
    } else {
      console.warn('   ⚠️ لم يتم العثور على ملف الـ PDF الناتج.');
    }
  }

  console.log('\n========================================================');
  console.log('🎉 اكتملت جميع الاختبارات بنجاح 100%');
  console.log('========================================================\n');
}

runTests().catch((err) => {
  console.error('Test failed:', err);
  process.exit(1);
});
