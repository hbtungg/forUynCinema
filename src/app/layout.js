// src/app/layout.js
import { Chakra_Petch, JetBrains_Mono } from "next/font/google";
import Providers from "@/components/Providers";
import { getSiteSettings } from "@/lib/siteSettings";
import { getThemeInitScript } from "@/lib/theme";

import "./globals.css";

const retroFont = Chakra_Petch({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-retro",
  display: "swap",
});

const retroMonoFont = JetBrains_Mono({
  subsets: ["latin", "vietnamese"],
  weight: ["400", "500", "600", "700"],
  variable: "--font-retro-mono",
  display: "swap",
});



export const viewport = { viewportFit: "cover", themeColor: "#050505" };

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
  const themeInitScript = getThemeInitScript(defaultTheme);

  return (
    <html
      lang="vi"
      className={`dark ${retroFont.variable} ${retroMonoFont.variable}`}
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
        <Providers defaultTheme={defaultTheme} noelEventEnabled={noelEventEnabled}>
          {children}
        </Providers>
      </body>
    </html>
  );
}