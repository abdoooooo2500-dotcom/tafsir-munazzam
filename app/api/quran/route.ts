import { NextRequest, NextResponse } from 'next/server';
import { getSurahs, getPageUthmani, getSurahUthmani } from '@/lib/quranData';

export const dynamic = 'force-dynamic';

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const action = searchParams.get('action') || 'surahs';

    if (action === 'surahs') {
      const surahs = await getSurahs();
      return NextResponse.json({ success: true, surahs });
    }

    if (action === 'page') {
      const pageStr = searchParams.get('page');
      const pageNum = parseInt(pageStr || '1', 10);
      if (isNaN(pageNum) || pageNum < 1 || pageNum > 604) {
        return NextResponse.json({ error: 'رقم الصفحة يجب أن يكون بين 1 و 604' }, { status: 400 });
      }
      const pageData = await getPageUthmani(pageNum);
      return NextResponse.json({ success: true, page: pageData });
    }

    if (action === 'surah') {
      const surahStr = searchParams.get('surah');
      const surahNum = parseInt(surahStr || '1', 10);
      if (isNaN(surahNum) || surahNum < 1 || surahNum > 114) {
        return NextResponse.json({ error: 'رقم السورة يجب أن يكون بين 1 و 114' }, { status: 400 });
      }
      const ayahs = await getSurahUthmani(surahNum);
      return NextResponse.json({ success: true, ayahs });
    }

    return NextResponse.json({ error: 'إجراء غير معروف' }, { status: 400 });
  } catch (error: any) {
    console.error('Quran API Error:', error);
    return NextResponse.json({ error: error.message || 'فشل جلب بيانات القرآن' }, { status: 500 });
  }
}
