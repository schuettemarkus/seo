import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'SEO & AEO Visibility Platform',
  description: 'Unified SEO and AI visibility platform for agencies',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className="min-h-screen antialiased">{children}</body>
    </html>
  );
}
