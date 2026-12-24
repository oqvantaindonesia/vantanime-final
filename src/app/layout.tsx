import "./globals.css";
import type { Metadata } from "next";
import localFont from "next/font/local";

import Splash from "@/components/vanta/splash";
import BottomNav from "@/components/vanta/bottom-nav";
import InkTransition from "@/components/vanta/ink-transition";
import NavBar from "@/components/navbar";
import Footer from "@/components/footer";
import Script from "next/script";
import QueryProvider from "@/providers/query-provider";

import { ThemeProvider } from "@/components/theme-provider";

import { Toaster } from "@/components/ui/sonner";

const roboto = localFont({
  src: "./fonts/roboto.woff",
  weight: "300 900",
  declarations: [{ prop: "font-stretch", value: "75% 100%" }],
});
const kana = localFont({
  src: "./fonts/kana.woff",
  variable: "--font-kana",
  weight: "900",
  preload: false,
});

const APP_NAME = "Vantanime";
const APP_DEFAULT_TITLE = "Vantanime";
const APP_DESCRIPTION = "Temukan, ikuti, dan tonton anime.";

export const metadata: Metadata = {
  applicationName: APP_NAME,
  title: APP_DEFAULT_TITLE,
  description: APP_DESCRIPTION,
  appleWebApp: {
    capable: true,
    statusBarStyle: "default",
    title: APP_DEFAULT_TITLE,
  },
  manifest: "/manifest.json",
  formatDetection: {
    telephone: false,
  },
  openGraph: {
    type: "website",
    siteName: APP_NAME,
    title: APP_DEFAULT_TITLE,
    description: APP_DESCRIPTION,
  },
  twitter: {
    card: "summary",
    title: APP_DEFAULT_TITLE,
    description: APP_DESCRIPTION,
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="id" suppressHydrationWarning>
      <head>
        <Script
          src="https://www.googletagmanager.com/gtag/js?id=G-X9RZ58XPH1"
          strategy="afterInteractive"
        />
        <Script id="google-analytics" strategy="afterInteractive">
          {`
          window.dataLayer = window.dataLayer || [];
          function gtag(){dataLayer.push(arguments);}
          gtag('js', new Date());

          gtag('config', 'G-X9RZ58XPH1');`}
        </Script>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(sessionStorage.getItem("vantanime-splash"))document.documentElement.classList.add("no-splash")}catch(e){}`,
          }}
        />
        <link rel="icon" href="/icon.png" type="image/png" sizes="192x192" />
      </head>
      <body
        className={`${roboto.className} ${kana.variable} antialiased max-w-[100vw] overflow-x-hidden`}
      >
        <ThemeProvider
          attribute="class"
          defaultTheme="dark"
          enableSystem
          disableTransitionOnChange
        >
          <QueryProvider>
            <Splash />
            <NavBar />
            {children}
            <Footer />
            <BottomNav />
            <InkTransition />
          </QueryProvider>
        </ThemeProvider>
        <Toaster />
      </body>
    </html>
  );
}
