import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";

// General Sans Variable, same file as tht-thrive-guide.
const generalSans = localFont({
  src: "./fonts/GeneralSans-Variable.woff2",
  weight: "200 700",
  style: "normal",
  display: "swap",
  variable: "--font",
});

export const metadata: Metadata = {
  title: "Design Agents · THT",
  description: "Status of every design agent, by ticket",
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" className={generalSans.variable}>
      <body>{children}</body>
    </html>
  );
}
