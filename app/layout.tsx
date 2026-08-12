import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Tractus",
  description: "Branch conversations without losing the thread.",
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
