import type { Metadata } from "next";
import "./globals.css";

const hindiAksharIcon = `data:image/svg+xml,${encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
    <rect width="64" height="64" rx="14" fill="#0f766e"/>
    <text x="32" y="45" text-anchor="middle" font-family="Noto Sans Devanagari, Mangal, sans-serif" font-size="36" font-weight="700" fill="#fef3c7">अ</text>
  </svg>`
)}`;

export const metadata: Metadata = {
  title: "Redeem Code",
  description: "कक्षा 6 अभ्यास और इनाम पोर्टल — पढ़ो और जीतो",
  icons: {
    icon: hindiAksharIcon,
    shortcut: hindiAksharIcon,
    apple: hindiAksharIcon,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="hi">
      <body className="antialiased selection:bg-teal-200 selection:text-stone-900">
        {children}
      </body>
    </html>
  );
}