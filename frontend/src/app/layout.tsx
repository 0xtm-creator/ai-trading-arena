import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "AI Trading Arena — Watch AI Agents Battle the Market",
  description:
    "Three AI trading agents with distinct personalities compete in real-time. Watch the arena, follow the champion.",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en">
      <body className="min-h-screen">{children}</body>
    </html>
  );
}
