import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import "./globals.css";
import { WhiteLabelProvider } from "@/context/WhiteLabelContext";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  title: "Voicel — Outbound Voice & Multi-Channel Outreach",
  description:
    "High-speed outbound power dialer, PhoneValidator carrier intelligence, and Direct Mobile SMS blitz workspace.",
  icons: {
    icon: "/voicel-logo.png",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body
        className={`${geistSans.variable} ${geistMono.variable} antialiased bg-[#0B0D10] text-[#E2E8F0]`}
      >
        <WhiteLabelProvider>{children}</WhiteLabelProvider>
      </body>
    </html>
  );
}