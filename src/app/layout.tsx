import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";

const inter = Inter({ subsets: ["latin"] });

export const metadata: Metadata = {
  title: "System Design Playground",
  description: "Build and validate system designs with drag-and-drop",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} antialiased`} style={{ fontFeatureSettings: '"cv02", "cv03", "cv04", "cv11"' }}>{children}</body>
    </html>
  );
}
