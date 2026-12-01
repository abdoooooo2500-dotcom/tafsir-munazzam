import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'منصة التفسير المنظّم للقرآن الكريم (بالترتيب الخماسي)',
  description: 'تطبيق موثّق لتفسير القرآن الكريم بالترتيب الخماسي وربطه بأمهات كتب التراث مع التصدير إلى PDF قابل للطباعة',
  icons: {
    icon: '/favicon.ico',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="ar" dir="rtl">
      <body className="min-h-screen bg-[#FAF8F4] text-gray-900 antialiased selection:bg-[#064E3B] selection:text-[#FAF8F4]">
        {children}
      </body>
    </html>
  );
}
