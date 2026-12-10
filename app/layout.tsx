import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Pataka Sang Hyang Naga Amawabhumi",
  description:
    "Kisah pilih sendiri petualanganmu: seorang juru tulis keraton menyelidiki hilangnya pataka di Trowulan, Majapahit.",
};

export default function RootLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="id">
      <body>{children}</body>
    </html>
  );
}
