import type { Metadata } from "next";
import { Inter } from "next/font/google";
import "./globals.css";
import { Toaster } from "sonner";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const FAVICON_DATA_URI =
  "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 32 32'%3E%3Cdefs%3E%3ClinearGradient id='g' x1='0' y1='0' x2='0' y2='1'%3E%3Cstop offset='0%25' stop-color='%232563EB'/%3E%3Cstop offset='100%25' stop-color='%234338CA'/%3E%3C/linearGradient%3E%3C/defs%3E%3Crect width='32' height='32' rx='8' fill='url(%23g)'/%3E%3Cpath d='M9 22l11-11' stroke='%23fff' stroke-width='3.5' stroke-linecap='round'/%3E%3Ccircle cx='21' cy='10' r='4.2' fill='%23fff'/%3E%3Ccircle cx='21' cy='10' r='2' fill='%233150DC'/%3E%3Ccircle cx='23' cy='23' r='4.5' fill='%230F172A' stroke='%23fff' stroke-width='1.5'/%3E%3C/svg%3E";

export const metadata: Metadata = {
  title: "ServisKu — Sistem Manajemen Servis Laptop & HP",
  description: "Platform manajemen servis laptop dan smartphone profesional, transparan, dan terpercaya.",
  keywords: ["servis laptop", "servis hp", "perbaikan smartphone", "servis komputer jakarta", "tracking servis"],
  icons: {
    icon: [{ url: FAVICON_DATA_URI, type: "image/svg+xml" }],
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" className={inter.variable}>
      <body className="min-h-screen bg-slate-50/60 font-sans text-slate-900 antialiased selection:bg-blue-600 selection:text-white">
        {children}
        <Toaster position="top-right" richColors closeButton />
      </body>
    </html>
  );
}
