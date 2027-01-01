import type { Metadata } from 'next';
import './globals.css';
export const metadata: Metadata = {
  title: 'ClearCampus | Academic workspace',
  description: 'A secure foundation for academic operations and examination clearance.',
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>{children}</body>
    </html>
  );
}
