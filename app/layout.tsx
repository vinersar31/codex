import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Codex",
  description: "Personal developer knowledge base and AI-powered search tool",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="bg-slate-900 text-slate-100 min-h-screen font-sans antialiased">{children}</body>
    </html>
  );
}
