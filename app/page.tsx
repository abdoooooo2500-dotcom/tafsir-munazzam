'use client';

import React, { useState, useEffect, useRef } from 'react';
import {
  BookOpen,
  Settings,
  Download,
  Printer,
  Copy,
  Check,
  Play,
  Pause,
  RotateCcw,
  Sparkles,
  Info,
  ChevronDown,
  Layers,
  FileText,
  Search,
  ExternalLink,
  Bookmark,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Trash2
} from 'lucide-react';
import { formatSurahTitle, cleanSurahBare } from '@/lib/surahUtils';
import { StructuredAyahOutput } from '@/lib/geminiTafsir';

interface SurahMeta {
  number: number;
  name: string;
  englishName: string;
  numberOfAyahs: number;
  revelationType: string;
}

// Wraps any ﴿quranic words﴾ inside a paragraph with the Amiri quran font
function renderWithQuranicWords(text: string | undefined): React.ReactNode {
  if (!text) return 'لا توجد بيانات';
  const parts = text.split(/(﴿[^﴾]*﴾)/g);
  return parts.map((part, i) =>
    part.startsWith('﴿') && part.endsWith('﴾') ? (
      <span key={i} className="font-quran text-[#064E3B] font-medium">
        {part}
      </span>
    ) : (
      <React.Fragment key={i}>{part}</React.Fragment>
    )
  );
}

// Same idea but returns an HTML string, used for the server-generated PDF
function wrapQuranicWordsHtml(text: string | undefined): string {
  if (!text) return '';
  return text.replace(
    /(﴿[^﴾]*﴾)/g,
    '<span class="font-quran" style="font-family: var(--font-amiri, serif);">$1</span>'
  );
}

export default function HomePage() {
  // Surah list & selection
  const [surahs, setSurahs] = useState<SurahMeta[]>([]);
  const [selectedSurah, setSelectedSurah] = useState<number>(103);
  const [activeTab, setActiveTab] = useState<'range' | 'full' | 'page'>('full');

  // Ranges
  const [startAyah, setStartAyah] = useState<number>(1);
  const [endAyah, setEndAyah] = useState<number>(3);
  const [pageNumber, setPageNumber] = useState<number>(601);
  const [pageInfo, setPageInfo] = useState<string>('');

  // Cache settings
  const [bypassCache, setBypassCache] = useState<boolean>(false);

  // Settings
  const [apiKey, setApiKey] = useState<string>('');
  const [model, setModel] = useState<string>('gemini-2.5-flash');
  const [showSettings, setShowSettings] = useState<boolean>(false);

  // Generation state
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isPaused, setIsPaused] = useState<boolean>(false);
  const [progress, setProgress] = useState<{ current: number; total: number; message: string }>({
    current: 0,
    total: 0,
    message: '',
  });

  // Results (Structured JSON)
  const [ayahsList, setAyahsList] = useState<StructuredAyahOutput[]>([]);
  const [markdownOutput, setMarkdownOutput] = useState<string>('');
  const [displayedSurahNum, setDisplayedSurahNum] = useState<number | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [isPdfLoading, setIsPdfLoading] = useState<boolean>(false);

  // References for pause / cancel control
  const pauseRef = useRef<boolean>(false);
  const cancelRef = useRef<boolean>(false);

  // Clean old legacy cache on initial load
  useEffect(() => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tafsir_') && !k.startsWith('tafsir_v2_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    } catch {}

    // Load local settings
    const savedKey = localStorage.getItem('gemini_api_key');
    if (savedKey) setApiKey(savedKey);
    const savedModel = localStorage.getItem('gemini_model');
    if (savedModel) setModel(savedModel);

    // Fetch surah list
    fetch('/api/quran?action=surahs')
      .then((res) => res.json())
      .then((data) => {
        if (data.surahs) {
          setSurahs(data.surahs);
        }
      })
      .catch((err) => console.error('Error fetching surahs:', err));
  }, []);

  // Update verse range defaults when surah changes & clear mismatching old cards
  useEffect(() => {
    const cur = surahs.find((s) => s.number === selectedSurah);
    if (cur) {
      if (activeTab === 'full') {
        setStartAyah(1);
        setEndAyah(cur.numberOfAyahs);
      } else if (activeTab === 'range') {
        setStartAyah(1);
        setEndAyah(Math.min(5, cur.numberOfAyahs));
      }
    }
  }, [selectedSurah, activeTab, surahs]);

  // Handle page number change
  const handlePageLookup = async (pNum: number) => {
    try {
      const res = await fetch(`/api/quran?action=page&page=${pNum}`);
      const data = await res.json();
      if (data.page && data.page.ayahs && data.page.ayahs.length > 0) {
        const first = data.page.ayahs[0];
        const last = data.page.ayahs[data.page.ayahs.length - 1];
        setSelectedSurah(first.surahNumber);
        setStartAyah(first.numberInSurah);
        setEndAyah(last.numberInSurah);
        setPageInfo(`صفحة ${pNum}: ${formatSurahTitle(first.surahName, first.surahNumber)} (الآيات ${first.numberInSurah} - ${last.numberInSurah})`);
      }
    } catch (e) {
      console.error(e);
    }
  };

  const currentSurahMeta = surahs.find((s) => s.number === selectedSurah);
  const currentCleanTitle = currentSurahMeta ? formatSurahTitle(currentSurahMeta.name, currentSurahMeta.number) : '';

  // Save Settings
  const handleSaveSettings = () => {
    localStorage.setItem('gemini_api_key', apiKey);
    localStorage.setItem('gemini_model', model);
    setShowSettings(false);
  };

  // Clear all cached results
  const handleClearCache = () => {
    try {
      const keysToRemove: string[] = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith('tafsir_v2_')) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
      alert(`تم بنجاح مسح ${keysToRemove.length} نتيجة محفوظة في الكاش.`);
    } catch {}
  };

  // Construct unique cache key
  const getCacheKey = (surahNum: number, from: number, to: number) => {
    return `tafsir_v2_${activeTab}_${surahNum}_${from}_${to}_${activeTab === 'page' ? pageNumber : '0'}`;
  };

  // Run interpretation (batching by 5 ayahs)
  const handleStartGeneration = async () => {
    if (!currentSurahMeta) return;

    const from = Math.max(1, startAyah);
    const to = Math.min(currentSurahMeta.numberOfAyahs, Math.max(from, endAyah));
    const totalAyahs = to - from + 1;
    const targetSurahNum = selectedSurah;

    // 1. Check Cache first (unless bypassCache is on)
    const cacheKey = getCacheKey(targetSurahNum, from, to);
    if (!bypassCache) {
      try {
        const cachedItem = localStorage.getItem(cacheKey);
        if (cachedItem) {
          const parsedCache = JSON.parse(cachedItem);
          if (parsedCache && Array.isArray(parsedCache.ayahs) && parsedCache.ayahs.length > 0) {
            setAyahsList(parsedCache.ayahs);
            setMarkdownOutput(parsedCache.text || '');
            setDisplayedSurahNum(targetSurahNum);
            setErrorMsg(null);
            setProgress({
              current: parsedCache.ayahs.length,
              total: parsedCache.ayahs.length,
              message: `تم تحميل النتيجة فوراً من الذاكرة المحلية (الكاش).`,
            });
            return;
          }
        }
      } catch (e) {
        console.warn('Cache read error:', e);
      }
    }

    // 2. Clear old state IMMEDIATELY to prevent showing old surah data
    setAyahsList([]);
    setMarkdownOutput('');
    setDisplayedSurahNum(targetSurahNum);
    setErrorMsg(null);
    setIsGenerating(true);
    setIsPaused(false);
    pauseRef.current = false;
    cancelRef.current = false;

    // Fast first batch (2 ayahs) for instant UI response, then 3-ayah batches in parallel
    const allBatches: { index: number; start: number; end: number }[] = [];
    let cursor = from;
    let bIdx = 0;
    while (cursor <= to) {
      const size = bIdx === 0 ? 2 : 3;
      allBatches.push({
        index: bIdx,
        start: cursor,
        end: Math.min(cursor + size - 1, to),
      });
      cursor += size;
      bIdx++;
    }

    const batchAyahsMap: (StructuredAyahOutput[] | null)[] = new Array(allBatches.length).fill(null);
    const batchMarkdownMap: (string | null)[] = new Array(allBatches.length).fill(null);
    let completedAyahs = 0;
    let firstError: string | null = null;
    let nextBatchPointer = 0;

    setProgress({
      current: 0,
      total: totalAyahs,
      message: `جاري ربط المراجع وتفسير ${currentCleanTitle} (${totalAyahs} آية)...`,
    });

    const processBatch = async (batch: { index: number; start: number; end: number }) => {
      const response = await fetch('/api/tafsir', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          surah: targetSurahNum,
          startAyah: batch.start,
          endAyah: batch.end,
          apiKey: apiKey || undefined,
          model: model || undefined,
        }),
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => ({}));
        throw new Error(errData.error || `خطأ في الخادم (كود: ${response.status})`);
      }

      const data = await response.json();
      if (!data.ayahs || !Array.isArray(data.ayahs)) {
        throw new Error('لم تُرجع الدفعة مصفوفة آيات صالحة');
      }

      batchAyahsMap[batch.index] = data.ayahs;
      batchMarkdownMap[batch.index] = data.text || '';
      completedAyahs += data.ayahs.length;

      // Combine completed batches in exact ascending order
      const orderedAyahs = batchAyahsMap.flatMap((chunk) => chunk || []);
      const orderedMarkdown = batchMarkdownMap.filter((md): md is string => Boolean(md)).join('\n\n---\n\n');

      setAyahsList(orderedAyahs);
      setMarkdownOutput(orderedMarkdown);

      setProgress({
        current: completedAyahs,
        total: totalAyahs,
        message: `تم تفسير ${completedAyahs} من ${totalAyahs} آية...`,
      });
    };

    const worker = async () => {
      while (true) {
        if (cancelRef.current || firstError) return;

        while (pauseRef.current) {
          await new Promise((r) => setTimeout(r, 300));
          if (cancelRef.current || firstError) return;
        }

        const currentIdx = nextBatchPointer++;
        if (currentIdx >= allBatches.length) return;

        const batch = allBatches[currentIdx];
        try {
          await processBatch(batch);
        } catch (err: any) {
          console.error('Batch error:', err);
          if (!firstError) {
            firstError = `توقف التوليد عند الآية ${batch.start}: ${err.message}`;
          }
          return;
        }
      }
    };

    const CONCURRENCY = Math.min(3, allBatches.length);
    await Promise.all(Array.from({ length: CONCURRENCY }, () => worker()));

    if (firstError) {
      setErrorMsg(firstError);
      setIsGenerating(false);
      return;
    }

    if (cancelRef.current) {
      setIsGenerating(false);
      return;
    }

    const finalAyahs = batchAyahsMap.flatMap((chunk) => chunk || []);
    const finalMarkdown = batchMarkdownMap.filter((md): md is string => Boolean(md)).join('\n\n---\n\n');

    // Finished
    setIsGenerating(false);
    setProgress({
      current: finalAyahs.length,
      total: totalAyahs,
      message: `تم بنجاح تفسير جميع الآيات المطلوبة (${finalAyahs.length} آية).`,
    });

    // Save to localStorage
    try {
      localStorage.setItem(
        cacheKey,
        JSON.stringify({
          surah: targetSurahNum,
          surahName: currentSurahMeta.name,
          startAyah: from,
          endAyah: to,
          ayahs: finalAyahs,
          text: finalMarkdown,
          date: new Date().toLocaleDateString('ar-EG'),
        })
      );
    } catch (e) {
      console.warn('Failed to save to localStorage:', e);
    }
  };

  // Toggle pause
  const togglePause = () => {
    pauseRef.current = !pauseRef.current;
    setIsPaused(pauseRef.current);
  };

  // Cancel generation
  const handleCancel = () => {
    cancelRef.current = true;
    setIsGenerating(false);
    setIsPaused(false);
  };

  // Copy Markdown
  const handleCopy = () => {
    if (!markdownOutput) return;
    navigator.clipboard.writeText(markdownOutput).then(() => {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    });
  };

  // Download .md
  const handleDownloadMarkdown = () => {
    if (!markdownOutput) return;
    const blob = new Blob([markdownOutput], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `تفسير_${cleanSurahBare(currentSurahMeta?.name || 'القرآن')}_الآيات_${startAyah}-${endAyah}.md`;
    a.click();
    URL.revokeObjectURL(url);
  };

  // Download direct Server-Generated PDF
  const handleDownloadPdf = async () => {
    if (!currentSurahMeta || ayahsList.length === 0) return;

    setIsPdfLoading(true);
    try {
      const displayTitle = formatSurahTitle(currentSurahMeta.name, currentSurahMeta.number);
      // Build clean HTML representation of cards
      const versesHtml = ayahsList
        .map(
          (item) => `
        <div class="ayah-card">
          <div class="ayah-header">
            <div class="ayah-tag">${displayTitle} — آية ${item.ayahNumber}</div>
            <div class="ayah-text">﴿${item.ayahText}﴾</div>
          </div>
          <div class="section-block">
            <div class="section-title">1️⃣ 🖼️ الصورة العامة والربط:</div>
            <div class="section-content">${wrapQuranicWordsHtml(item.overview)}</div>
          </div>
          <div class="section-block sec-asbab">
            <div class="section-title">2️⃣ 📜 سبب نزول الآية:</div>
            <div class="section-content">${wrapQuranicWordsHtml(item.sababAlNuzul)}</div>
          </div>
          <div class="section-block">
            <div class="section-title">3️⃣ 📚 تفسير الآية:</div>
            <div class="section-content">${wrapQuranicWordsHtml(item.fullTafsir)}</div>
          </div>
          <div class="section-block">
            <div class="section-title">4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:</div>
            <div class="section-content">${wrapQuranicWordsHtml(item.difficultWords)}</div>
          </div>
          <div class="section-block sec-ammiya">
            <div class="section-title">5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي):</div>
            <div class="section-content">${wrapQuranicWordsHtml(item.egyptianTafsir)}</div>
          </div>
        </div>
      `
        )
        .join('\n');

      const res = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          title: `تفسير ${displayTitle}`,
          surahName: currentSurahMeta.name,
          rangeText: `الآيات (${startAyah} إلى ${endAyah})`,
          totalVerses: ayahsList.length,
          versesHtml,
        }),
      });

      if (!res.ok) {
        throw new Error('فشل توليد ملف الـ PDF من الخادم، سيتم استخدام طباعة المتصفح كبديل.');
      }

      const contentType = res.headers.get('content-type');
      if (contentType && contentType.includes('application/pdf')) {
        const blob = await res.blob();
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `تفسير_${cleanSurahBare(currentSurahMeta.name)}.pdf`;
        a.click();
        URL.revokeObjectURL(url);
      } else {
        // Fallback: trigger browser print
        window.print();
      }
    } catch (e: any) {
      console.warn('Direct PDF download failed, falling back to window.print():', e.message);
      window.print();
    } finally {
      setIsPdfLoading(false);
    }
  };

  const isOldResultDisplayed = displayedSurahNum !== null && displayedSurahNum !== selectedSurah;

  return (
    <div className="min-h-screen flex flex-col justify-between">
      {/* Top Navbar */}
      <header className="sticky top-0 z-40 bg-[#064E3B] text-[#FAF8F4] shadow-md border-b border-[#065F46] no-print">
        <div className="max-w-5xl mx-auto px-4 py-3 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-full bg-[#FAF8F4]/10 border border-[#FAF8F4]/20 flex items-center justify-center text-amber-300">
              <BookOpen className="w-5 h-5" />
            </div>
            <div>
              <h1 className="text-lg md:text-xl font-bold font-cairo leading-tight">
                منصة التفسير المنظّم
              </h1>
              <p className="text-xs text-amber-200/90 font-light">
                بالترتيب الخماسي الموثّق والشرح القصصي العامي
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowSettings(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-emerald-800/80 hover:bg-emerald-700 text-xs md:text-sm text-white transition-colors border border-emerald-600/50"
              title="إعدادات الـ API والموديل"
            >
              <Settings className="w-4 h-4 text-amber-300" />
              <span className="hidden sm:inline">الإعدادات</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Container */}
      <main className="max-w-5xl w-full mx-auto px-4 py-6 flex-grow">
        {/* Selection Card (no-print) */}
        <section className="bg-white rounded-2xl p-5 md:p-6 shadow-sm border border-[#E8E2D5] mb-8 no-print">
          {/* Tabs */}
          <div className="flex border-b border-gray-200 mb-5 gap-2 overflow-x-auto">
            <button
              onClick={() => setActiveTab('full')}
              className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap ${
                activeTab === 'full'
                  ? 'border-[#064E3B] text-[#064E3B]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📖 سورة كاملة
            </button>
            <button
              onClick={() => setActiveTab('range')}
              className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap ${
                activeTab === 'range'
                  ? 'border-[#064E3B] text-[#064E3B]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📑 سورة ونطاق آيات
            </button>
            <button
              onClick={() => setActiveTab('page')}
              className={`pb-3 px-4 font-semibold text-sm transition-colors border-b-2 whitespace-nowrap ${
                activeTab === 'page'
                  ? 'border-[#064E3B] text-[#064E3B]'
                  : 'border-transparent text-gray-500 hover:text-gray-700'
              }`}
            >
              📄 صفحة من المصحف
            </button>
          </div>

          {/* Form Fields */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-5">
            {/* Surah dropdown */}
            <div className="md:col-span-1">
              <label className="block text-xs font-bold text-gray-700 mb-1.5">
                اختر السورة (114 سورة):
              </label>
              <select
                value={selectedSurah}
                onChange={(e) => {
                  setSelectedSurah(Number(e.target.value));
                  setErrorMsg(null);
                }}
                className="w-full bg-[#FAF8F4] border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
              >
                {surahs.map((s) => (
                  <option key={s.number} value={s.number}>
                    {s.number}. {cleanSurahBare(s.name)} ({s.numberOfAyahs} آية)
                  </option>
                ))}
              </select>
            </div>

            {/* Range selection or Page selection */}
            {activeTab === 'range' && (
              <>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    من آية:
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={currentSurahMeta?.numberOfAyahs || 1}
                    value={startAyah}
                    onChange={(e) => setStartAyah(Number(e.target.value))}
                    className="w-full bg-[#FAF8F4] border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold text-gray-700 mb-1.5">
                    إلى آية:
                  </label>
                  <input
                    type="number"
                    min={startAyah}
                    max={currentSurahMeta?.numberOfAyahs || 1}
                    value={endAyah}
                    onChange={(e) => setEndAyah(Number(e.target.value))}
                    className="w-full bg-[#FAF8F4] border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                  />
                </div>
              </>
            )}

            {activeTab === 'full' && (
              <div className="md:col-span-2 flex items-center bg-[#FAF8F4] rounded-xl px-4 py-2 border border-dashed border-[#B45309]/50">
                <Info className="w-5 h-5 text-[#B45309] ml-3 flex-shrink-0" />
                <span className="text-xs md:text-sm text-gray-700">
                  سيتم تفسير <strong>{currentCleanTitle}</strong> بالكامل آيةً آية (من 1 إلى{' '}
                  {currentSurahMeta?.numberOfAyahs}) بنظام الدفعات المتتالية.
                </span>
              </div>
            )}

            {activeTab === 'page' && (
              <div className="md:col-span-2">
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  أدخل رقم الصفحة في المصحف (1 إلى 604):
                </label>
                <div className="flex gap-2">
                  <input
                    type="number"
                    min={1}
                    max={604}
                    value={pageNumber}
                    onChange={(e) => setPageNumber(Number(e.target.value))}
                    className="w-32 bg-[#FAF8F4] border border-gray-300 rounded-xl px-3 py-2.5 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                  />
                  <button
                    type="button"
                    onClick={() => handlePageLookup(pageNumber)}
                    className="px-4 py-2 bg-emerald-800 text-white rounded-xl text-sm font-medium hover:bg-emerald-700"
                  >
                    تحديد آيات الصفحة
                  </button>
                </div>
                {pageInfo && <p className="text-xs text-emerald-800 mt-2 font-medium">{pageInfo}</p>}
              </div>
            )}
          </div>

          {/* Options: Bypass cache toggle */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pt-2 text-xs text-gray-600 border-t border-gray-100">
            <label className="flex items-center gap-2 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={bypassCache}
                onChange={(e) => setBypassCache(e.target.checked)}
                className="w-4 h-4 text-[#064E3B] rounded focus:ring-[#064E3B]"
              />
              <span className="font-semibold text-gray-700">
                إعادة التوليد وتجاوز الكاش (Bypass Cache)
              </span>
            </label>

            <span className="text-gray-400">
              المراجع المعتمدة: الطبري، الميسر، السراج، الواحدي، الوادعي
            </span>
          </div>

          {/* Action buttons & batching info */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100">
            {isOldResultDisplayed ? (
              <div className="text-xs text-amber-700 bg-amber-50 px-3 py-1.5 rounded-lg border border-amber-200 flex items-center gap-1.5">
                <AlertCircle className="w-4 h-4 text-amber-600 flex-shrink-0" />
                <span>
                  تم تغيير السورة المختارة إلى {currentCleanTitle}. اضغط «بدء التفسير» للتحديث.
                </span>
              </div>
            ) : (
              <div className="text-xs text-gray-500 flex items-center gap-1.5">
                <span className="inline-block w-2 h-2 rounded-full bg-emerald-600"></span>
                <span>المخرجات مهيكلة بصيغة JSON خماسية مطابقة للضوابط</span>
              </div>
            )}

            <div className="flex items-center gap-2 w-full sm:w-auto">
              {isGenerating ? (
                <>
                  <button
                    onClick={togglePause}
                    className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-amber-600 text-white hover:bg-amber-700 font-semibold text-sm transition-all shadow-sm"
                  >
                    {isPaused ? <Play className="w-4 h-4" /> : <Pause className="w-4 h-4" />}
                    <span>{isPaused ? 'استكمال' : 'إيقاف مؤقت'}</span>
                  </button>
                  <button
                    onClick={handleCancel}
                    className="flex items-center justify-center gap-1.5 px-3 py-2.5 rounded-xl bg-gray-200 text-gray-700 hover:bg-gray-300 font-medium text-sm transition-all"
                  >
                    إلغاء
                  </button>
                </>
              ) : (
                <button
                  onClick={handleStartGeneration}
                  className="w-full sm:w-auto flex items-center justify-center gap-2 px-6 py-2.5 rounded-xl bg-[#064E3B] hover:bg-[#065F46] text-white font-bold text-sm md:text-base transition-all shadow hover:shadow-md active:scale-[0.99]"
                >
                  <Sparkles className="w-4 h-4 text-amber-300" />
                  <span>بدء التفسير المنظّم</span>
                </button>
              )}
            </div>
          </div>

          {/* Progress bar */}
          {isGenerating && (
            <div className="mt-5 p-4 rounded-xl bg-[#FCFBF8] border border-[#E8E2D5]">
              <div className="flex justify-between items-center text-xs font-semibold text-gray-700 mb-2">
                <span>{progress.message}</span>
                <span>
                  {progress.current} / {progress.total} آية
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2.5 overflow-hidden">
                <div
                  className="bg-[#064E3B] h-2.5 rounded-full transition-all duration-300"
                  style={{
                    width: `${progress.total > 0 ? (progress.current / progress.total) * 100 : 5}%`,
                  }}
                ></div>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="mt-4 p-4 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs md:text-sm flex flex-col gap-2">
              <div className="flex items-start gap-2">
                <AlertCircle className="w-5 h-5 text-red-600 mt-0.5 flex-shrink-0" />
                <span className="font-semibold">{errorMsg}</span>
              </div>
              <p className="text-[11px] text-red-600/90 pr-7">
                تأكد من إدخال مفتاح Gemini API صالح في الإعدادات أو ملف <code>.env.local</code>.
              </p>
            </div>
          )}
        </section>

        {/* Results Toolbar (Shown when there is result) */}
        {ayahsList.length > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 bg-white p-4 rounded-xl border border-[#E8E2D5] mb-6 shadow-sm no-print">
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-gray-800">
                {currentCleanTitle}
              </span>
              <span className="text-xs bg-[#FAF8F4] text-[#B45309] font-bold px-2.5 py-0.5 rounded-full border border-[#B45309]/30">
                {ayahsList.length} آية مكتملة
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                onClick={handleDownloadPdf}
                disabled={isPdfLoading}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#064E3B] hover:bg-[#065F46] text-white text-xs md:text-sm font-semibold transition-all shadow-sm disabled:opacity-50"
              >
                <Printer className="w-4 h-4 text-amber-300" />
                <span>{isPdfLoading ? 'جاري التوليد...' : 'تحميل / طباعة PDF (A4)'}</span>
              </button>

              <button
                onClick={handleCopy}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F4] hover:bg-gray-100 text-gray-800 border border-gray-300 text-xs md:text-sm font-medium transition-all"
              >
                {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-gray-600" />}
                <span>{copied ? 'تم النسخ!' : 'نسخ (Markdown)'}</span>
              </button>

              <button
                onClick={handleDownloadMarkdown}
                className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#FAF8F4] hover:bg-gray-100 text-gray-800 border border-gray-300 text-xs md:text-sm font-medium transition-all"
              >
                <Download className="w-4 h-4 text-gray-600" />
                <span>تحميل .md</span>
              </button>
            </div>
          </div>
        )}

        {/* Print-Only Cover Page */}
        {ayahsList.length > 0 && (
          <div className="hidden print-only print-cover-page">
            <div className="text-sm font-bold bg-[#064E3B] text-white px-4 py-1 rounded-full mb-6">
              مشروع التفسير المنظّم للقرآن الكريم
            </div>
            <h1 className="text-4xl font-extrabold text-[#064E3B] mb-2 font-cairo">
              {currentCleanTitle}
            </h1>
            <div className="text-xl text-[#B45309] font-bold mb-6 font-cairo">
              الآيات ({startAyah} إلى {endAyah})
            </div>
            <p className="text-gray-600 text-sm mb-8">
              إجمالي الآيات المفسرة: {ayahsList.length} آية | الترتيب الخماسي المسند
            </p>

            <div className="border-t border-b border-gray-300 py-4 max-w-md mx-auto text-right text-xs leading-relaxed mb-6">
              <h4 className="font-bold text-[#064E3B] mb-2 text-sm">المراجع الخمسة المعتمدة:</h4>
              <ul className="list-disc pr-5 space-y-1 text-gray-700">
                <li><strong>أسباب النزول</strong> — للإمام الواحدي النيسابوري.</li>
                <li><strong>الصحيح المسند من أسباب النزول</strong> — للشيخ مقبل بن هادي الوادعي.</li>
                <li><strong>جامع البيان عن تأويل آي القرآن</strong> — للإمام ابن جرير الطبري.</li>
                <li><strong>التفسير الميسر</strong> — مجمع الملك فهد لطباعة المصحف الشريف.</li>
                <li><strong>السراج في بيان غريب القرآن</strong> — د. محمد بن عبد العزيز الخضيري.</li>
              </ul>
            </div>

            <div className="text-[11px] text-gray-500 max-w-lg bg-gray-50 p-3 rounded border">
              تنبيه: تم استقاء التفسير كاملاً من المراجع الخمسة التراثية المذكورة، مع إضافة الشرح القصصي بالعامية المصرية لتقريب المشهد والمعنى العملي للمسلم المعاصر.
            </div>
          </div>
        )}

        {/* Display Cards for each Ayah */}
        <div className="space-y-6">
          {ayahsList.map((ayah, index) => (
            <article
              key={index}
              className="ayah-card-container bg-white rounded-2xl p-5 md:p-7 shadow-sm border border-[#E8E2D5] transition-all hover:border-[#064E3B]/40"
            >
              {/* Header: Surah & Verse Number */}
              <div className="border-b-2 border-[#064E3B]/20 pb-4 mb-5">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs md:text-sm font-bold text-[#064E3B] bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
                    {currentCleanTitle} — آية {ayah.ayahNumber}
                  </span>
                  <span className="text-xs text-gray-400 font-mono">#{ayah.ayahNumber}</span>
                </div>
                {/* Uthmani text */}
                <p className="font-quran text-2xl md:text-3xl text-[#064E3B] leading-[2.2] text-center md:text-right font-normal my-2">
                  ﴿{ayah.ayahText}﴾
                </p>
              </div>

              {/* 5-Section Breakdown */}
              <div className="space-y-4">
                {/* 1. الصورة والربط */}
                <div className="section-box rounded-xl p-3.5 md:p-4 bg-[#FAF8F4] border-r-4 border-[#064E3B]">
                  <h3 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
                    <span>1️⃣ 🖼️ الصورة العامة والربط:</span>
                  </h3>
                  <p className="text-xs md:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {renderWithQuranicWords(ayah.overview)}
                  </p>
                </div>

                {/* 2. سبب النزول */}
                <div className="section-box rounded-xl p-3.5 md:p-4 bg-amber-50/70 border-r-4 border-[#B45309]">
                  <h3 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
                    <span>2️⃣ 📜 سبب نزول الآية:</span>
                  </h3>
                  <p className="text-xs md:text-sm text-gray-800 leading-relaxed whitespace-pre-wrap">
                    {renderWithQuranicWords(ayah.sababAlNuzul)}
                  </p>
                </div>

                {/* 3. تفسير الآية */}
                <div className="section-box rounded-xl p-3.5 md:p-4 bg-[#FAF8F4] border-r-4 border-[#064E3B]">
                  <h3 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
                    <span>3️⃣ 📚 تفسير الآية:</span>
                  </h3>
                  <p className="text-xs md:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {renderWithQuranicWords(ayah.fullTafsir)}
                  </p>
                </div>

                {/* 4. تفكيك الكلمات الصعبة */}
                <div className="section-box rounded-xl p-3.5 md:p-4 bg-[#FAF8F4] border-r-4 border-gray-400">
                  <h3 className="text-sm font-bold text-gray-900 mb-1.5 flex items-center gap-1.5">
                    <span>4️⃣ 🔍 تفكيك الكلمات الصعبة وتفسيرها:</span>
                  </h3>
                  <p className="text-xs md:text-sm text-gray-700 leading-relaxed whitespace-pre-wrap">
                    {renderWithQuranicWords(ayah.difficultWords)}
                  </p>
                </div>

                {/* 5. التفسير بالعامية المصرية */}
                <div className="section-box rounded-xl p-3.5 md:p-4 bg-emerald-50/80 border-r-4 border-emerald-600">
                  <h3 className="text-sm font-bold text-emerald-950 mb-1.5 flex items-center gap-1.5">
                    <span>5️⃣ 🗣️ التفسير بالعامية المصرية (الأسلوب القصصي والسينمائي):</span>
                  </h3>
                  <p className="text-xs md:text-sm text-emerald-900 leading-relaxed whitespace-pre-wrap font-medium">
                    {renderWithQuranicWords(ayah.egyptianTafsir)}
                  </p>
                </div>
              </div>
            </article>
          ))}
        </div>

        {/* Empty state prompt */}
        {ayahsList.length === 0 && !isGenerating && (
          <div className="text-center py-16 px-4 bg-white/60 rounded-2xl border border-dashed border-[#E8E2D5] my-6">
            <BookOpen className="w-12 h-12 text-[#064E3B]/40 mx-auto mb-3" />
            <h3 className="text-base md:text-lg font-bold text-gray-700 mb-1">
              اختر السورة والآيات واضغط «بدء التفسير المنظّم»
            </h3>
            <p className="text-xs md:text-sm text-gray-500 max-w-md mx-auto">
              سيقوم النظام بربط المصادر الخمسة آية بآية وإخراج الشرح بالترتيب الخماسي مع التصدير لملف PDF جاهز للطباعة A4.
            </p>
          </div>
        )}
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-[#E8E2D5] py-4 text-center text-xs text-gray-500 no-print">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>مشروع التفسير المنظّم للقرآن الكريم — مبني بالربط مع أمهات كتب التراث</span>
          <span className="text-[11px] text-gray-400">Next.js • Tailwind CSS • Gemini API JSON Mode</span>
        </div>
      </footer>

      {/* Settings Modal (Drawer) */}
      {showSettings && (
        <div className="fixed inset-0 z-50 bg-black/50 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-xl border border-gray-200 animate-in fade-in zoom-in duration-200">
            <div className="flex items-center justify-between border-b pb-3 mb-4">
              <div className="flex items-center gap-2 text-[#064E3B] font-bold">
                <Settings className="w-5 h-5 text-amber-500" />
                <span>إعدادات الاتصال والذاكرة</span>
              </div>
              <button
                onClick={() => setShowSettings(false)}
                className="text-gray-400 hover:text-gray-600 text-lg font-bold"
              >
                ✕
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  مفتاح Gemini API (اختياري إذا تم ضبطه في .env.local):
                </label>
                <input
                  type="password"
                  placeholder="AIzaSy..."
                  value={apiKey}
                  onChange={(e) => setApiKey(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-sm font-mono focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                />
                <p className="text-[11px] text-gray-500 mt-1">
                  إذا تركت هذا الحقل فارغاً، سيستخدم الخادم المفتاح المضبوط في ملف <code>.env.local</code>.
                </p>
              </div>

              <div>
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  موديل الذكاء الاصطناعي (الباقة المجانية):
                </label>
                <select
                  value={model}
                  onChange={(e) => setModel(e.target.value)}
                  className="w-full bg-gray-50 border border-gray-300 rounded-xl px-3 py-2 text-sm font-semibold text-gray-800 focus:outline-none focus:ring-2 focus:ring-[#064E3B]"
                >
                  <option value="gemini-2.5-flash">gemini-2.5-flash (موصى به وسريع يدعم JSON)</option>
                  <option value="gemini-3-flash-preview">gemini-3-flash-preview</option>
                  <option value="gemini-2.5-pro">gemini-2.5-pro (للتفسير الموسع)</option>
                </select>
              </div>

              <div className="pt-2 border-t">
                <label className="block text-xs font-bold text-gray-700 mb-1">
                  إدارة الذاكرة المؤقتة (Cache):
                </label>
                <button
                  type="button"
                  onClick={handleClearCache}
                  className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-gray-100 hover:bg-red-50 hover:text-red-700 text-xs text-gray-700 font-semibold transition-colors border"
                >
                  <Trash2 className="w-4 h-4 text-gray-500" />
                  <span>مسح جميع النتائج المخزنة مؤقتاً (Clear Cache)</span>
                </button>
              </div>
            </div>

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => setShowSettings(false)}
                className="px-4 py-2 rounded-xl text-xs font-medium text-gray-600 hover:bg-gray-100"
              >
                إلغاء
              </button>
              <button
                onClick={handleSaveSettings}
                className="px-5 py-2 rounded-xl text-xs font-bold bg-[#064E3B] text-white hover:bg-[#065F46]"
              >
                حفظ الإعدادات
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
