import type { Metadata } from "next";
import localFont from "next/font/local";
import { InteractionMotion } from "@/components/motion";
import Link from "next/link";
import { Header } from "@/components/header";
import { ArrowUp, Rss } from "lucide-react";
import { publicPath, site } from "@/lib/site";
import "./globals.css";
import "./showcase.css";

const display = localFont({
  src: "./fonts/bricolage.woff2",
  weight: "200 800",
  variable: "--display",
});
const text = localFont({ src: "./fonts/instrument.woff2", weight: "400 700", variable: "--text" });

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} 的个人博客`, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.name }],
  openGraph: {
    type: "website",
    siteName: site.name,
    locale: "zh_CN",
    images: ["/images/mountains.webp"],
  },
};

const themeScript = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("theme")==="dark")}catch{}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" data-scroll-behavior="smooth" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${site.name} 的个人博客`}
          href={publicPath("/rss.xml")}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body id="top" className={`${display.variable} ${text.variable} flex min-h-dvh flex-col`}>
        <a className="skip-link" href="#main">
          跳到正文
        </a>
        <InteractionMotion />
        <Header />
        <main id="main" tabIndex={-1} className="flex-1 outline-none">
          {children}
        </main>
        <footer className="shell site-footer">
          <span>
            © {new Date().getFullYear()} {site.name}
          </span>
          <div>
            <a
              href={publicPath("/rss.xml")}
              className="inline-flex items-center gap-1.5 hover:text-accent"
            >
              <Rss size={15} /> RSS 订阅
            </a>
            <Link href="/about" className="hover:text-ink">
              关于本站
            </Link>
            <a href="#top" className="to-top" aria-label="返回顶部">
              <ArrowUp size={18} aria-hidden />
            </a>
          </div>
        </footer>
      </body>
    </html>
  );
}
