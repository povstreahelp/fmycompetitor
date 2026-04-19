import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "FMC — F My Competitor",
  description: "Spy on competitors, analyze their strategy, get AI-powered content recommendations.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
