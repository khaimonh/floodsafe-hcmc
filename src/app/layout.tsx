import type { Metadata } from "next";
import { Chivo_Mono, Work_Sans } from "next/font/google";
import "./globals.css";
import { AppHeader } from "@/components/AppHeader";

const workSans = Work_Sans({
  variable: "--font-work-sans",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

const chivoMono = Chivo_Mono({
  variable: "--font-chivo-mono",
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "FloodSafe HCMC | AI Flood Forecast & Flood-Aware Navigation",
  description:
    "Ho Chi Minh City operational flood prototype uniting hyperlocal street depth forecasting, 3D hotspot mapping, and flood-aware motorbike navigation.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${workSans.variable} ${chivoMono.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[var(--paper-ground)] text-[var(--ink-primary)]">
        <AppHeader />
        <main className="flex-1 flex flex-col min-h-0">{children}</main>
      </body>
    </html>
  );
}
