import type { Metadata } from 'next';
import { Geist, Geist_Mono } from 'next/font/google';
import { Toaster } from 'sonner';

import '@/styles/global.css';

const geistSans = Geist({ subsets: ['latin'], variable: '--font-geist-sans' });
const geistMono = Geist_Mono({ subsets: ['latin'], variable: '--font-geist-mono' });

export const metadata: Metadata = {
  title: 'vQM — Quora Marketing Engine',
  description: 'The Smarketers workflow for qualified Quora research, expert answer drafting, and controlled publishing.',
  applicationName: 'vQM',
};

export default function RootLayout(props: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={`${geistSans.variable} ${geistMono.variable}`}>
      <body>
        {props.children}
        <Toaster richColors position="bottom-right" closeButton />
      </body>
    </html>
  );
}
