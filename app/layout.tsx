import { ClerkProvider } from "@clerk/nextjs";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { WebVitals } from "@/app/web-vitals";
import "./globals.css";

export const metadata: Metadata = {
  title: "StorePulse — Your store, without the bloat",
  description:
    "Build and grow your online store with smart inventory, built-in AI, and payments that work for your business.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: ReactNode;
}>) {
  return (
    <html lang="en">
      <body>
        <ClerkProvider>
          <WebVitals />
          {children}
        </ClerkProvider>
      </body>
    </html>
  );
}