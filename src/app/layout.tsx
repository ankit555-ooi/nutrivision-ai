import type { Metadata } from "next";
import { Suspense } from "react";
import { Instrument_Serif, Inter, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { ThemeProvider } from "@/components/theme-provider";
import { AuthProvider } from "@/components/auth-provider";
import { LanguageProvider } from "@/components/language-provider";
import { PwaProvider } from "@/components/pwa-provider";
import { AppShell } from "@/components/app-shell";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const instrumentSerif = Instrument_Serif({
  subsets: ["latin"],
  weight: "400",
  variable: "--font-instrument-serif",
  display: "swap",
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains-mono",
  display: "swap",
});

export const metadata: Metadata = {
  title: "NutriVision — Food Intelligence & Nutritional Biometrics",
  description:
    "Editorial nutrition intelligence combining visual Indian & global meal analysis, micronutrient biometrics, interactive 3D body mapping, food safety guidance, and cloud-synced tracking.",
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/icon-512.png", sizes: "512x512", type: "image/png" },
      { url: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { url: "/icon.svg", type: "image/svg+xml" },
    ],
    apple: [{ url: "/icon-192.png", sizes: "192x192", type: "image/png" }],
  },
  appleWebApp: {
    capable: true,
    statusBarStyle: "black-translucent",
    title: "NutriVision",
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`h-full antialiased dark ${inter.variable} ${instrumentSerif.variable} ${jetbrainsMono.variable}`}
      suppressHydrationWarning
    >
      <body className="min-h-full">
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(localStorage.getItem("nutrivision-theme-v2")==="light"){document.documentElement.classList.remove("dark");}}catch(e){}`,
          }}
        />
        <ThemeProvider>
          <AuthProvider>
            <LanguageProvider>
              <PwaProvider>
                <Suspense
                  fallback={
                    <div className="min-h-screen bg-[var(--nv-bg)] text-[var(--nv-ink)]">
                      {children}
                    </div>
                  }
                >
                  <AppShell>{children}</AppShell>
                </Suspense>
              </PwaProvider>
            </LanguageProvider>
          </AuthProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
