import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { Rss } from "lucide-react";
import { publicPath, site } from "@/lib/site";
import "./globals.css";
import "./showcase.css";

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
    <html lang="zh-CN" suppressHydrationWarning>
      <head>
        <link
          rel="alternate"
          type="application/rss+xml"
          title={`${site.name} 的个人博客`}
          href={publicPath("/rss.xml")}
        />
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
      </head>
      <body className="flex min-h-dvh flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <footer className="shell mt-16 flex justify-between border-t border-line py-8 text-sm text-muted">
          <span>
            © {new Date().getFullYear()} {site.name}
          </span>
          <div className="flex gap-5">
            <a
              href={publicPath("/rss.xml")}
              className="inline-flex items-center gap-1.5 hover:text-accent"
            >
              <Rss size={15} /> RSS 订阅
            </a>
            <Link href="/about" className="hover:text-ink">
              关于本站
            </Link>
          </div>
        </footer>
      </body>
    </html>
  );
}
