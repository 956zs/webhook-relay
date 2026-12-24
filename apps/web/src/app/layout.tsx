import type { Metadata, Viewport } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import { AuthProvider } from '@/lib/auth-context';

const mona = localFont({
  src: './fonts/mona-sans.woff2',
  weight: '200 900',
  declarations: [{ prop: 'font-stretch', value: '75% 125%' }],
  variable: '--font-mona',
});

export const metadata: Metadata = {
  title: 'Webhook Relay',
  description: '把任何 webhook 變成 Discord 訊息',
};

export const viewport: Viewport = {
  themeColor: '#000',
  colorScheme: 'dark',
  viewportFit: 'cover',
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="zh-Hant-TW" className={mona.variable}>
      <body>
        <AuthProvider>{children}</AuthProvider>
      </body>
    </html>
  );
}
