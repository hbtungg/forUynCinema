// src/app/layout.js
import { Be_Vietnam_Pro } from "next/font/google";
import localFont from "next/font/local";
import Providers from "@/components/Providers";
import { getSiteSettings } from "@/lib/siteSettings";
import { getThemeInitScript } from "@/lib/theme";

import "./globals.css";

const beVietnamPro = Be_Vietnam_Pro({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700", "800"],
  variable: "--font-be-vietnam-pro",
  display: "swap",
});

const sfPro = localFont({
  src: [
    { path: "./fonts/sf-pro/SF-Pro-Display-Regular.woff2", weight: "400", style: "normal" },
    { path: "./fonts/sf-pro/SF-Pro-Display-Medium.woff2", weight: "500", style: "normal" },
    { path: "./fonts/sf-pro/SF-Pro-Display-Semibold.woff2", weight: "600", style: "normal" },
    { path: "./fonts/sf-pro/SF-Pro-Display-Bold.woff2", weight: "700", style: "normal" },
    { path: "./fonts/sf-pro/SF-Pro-Display-Heavy.woff2", weight: "800", style: "normal" },
  ],
  variable: "--font-sf-pro",
  display: "swap",
  preload: false,
});

export const viewport = { viewportFit: "cover", themeColor: "#0e0f13" };

export const metadata = {
  // 🚀 ĐÃ SỬA: Thêm metadataBase để định vị domain thực tế trên Vercel của anh
  metadataBase: new URL("https://uynflix.vercel.app"),

  title: {
    default: "Uynflix",
    template: "%s - Uynflix",
  },
  description: "Khám phá phim mới, phim lẻ và phim bộ trên Uynflix.",

  appleWebApp: {
    capable: true,
    title: "Uynflix",
    statusBarStyle: "black-translucent",
  },

  openGraph: {
    title: "Uynflix",
    description: "Khám phá phim mới, phim lẻ và phim bộ trên Uynflix.",
    url: "https://uynflix.vercel.app",
    siteName: "Uynflix",
    images: [
      {
        url: "/opengraph-image.png",
        width: 1200,
        height: 630,
        alt: "Uynflix — Liquid Glass Cinema",
      },
    ],
    locale: "vi_VN",
    type: "website",
  },

  twitter: {
    card: "summary_large_image",
    title: "Uynflix",
    description: "Khám phá phim mới, phim lẻ và phim bộ trên Uynflix.",
    images: ["/opengraph-image.png"],
  },
};

export default async function RootLayout({ children }) {
  const siteSettings = await getSiteSettings();
  const defaultTheme = siteSettings.defaultTheme;
  const noelEventEnabled = Boolean(siteSettings.noelEventEnabled);
  const tetEventEnabled = Boolean(siteSettings.tetEventEnabled);
  const themeInitScript = getThemeInitScript(defaultTheme);

  return (
    <html
      lang="vi"
      className={`dark ${beVietnamPro.variable} ${sfPro.variable}`}
      data-theme={defaultTheme}
      suppressHydrationWarning
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
        <link rel="preconnect" href="https://phimapi.com" crossOrigin="anonymous" />
        <link rel="preconnect" href="https://phimimg.com" crossOrigin="anonymous" />
        <link rel="dns-prefetch" href="https://phim.nguonc.com" />
      </head>
      <body
        className={`text-on-surface antialiased`}
        suppressHydrationWarning
      >
        <Providers
          defaultTheme={defaultTheme}
          noelEventEnabled={noelEventEnabled}
          tetEventEnabled={tetEventEnabled}
        >
          {children}
        </Providers>
      </body>
    </html>
  );
}