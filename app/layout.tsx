import type { Metadata } from "next";
import Link from "next/link";
import { Header } from "@/components/header";
import { listPosts } from "@/lib/posts";
import { site } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL(site.url),
  title: { default: `${site.name} 的个人博客`, template: `%s · ${site.name}` },
  description: site.description,
  authors: [{ name: site.name }],
  openGraph: { type: "website", siteName: site.name, locale: "zh_CN", images: ["/images/mountains.webp"] },
};

const themeScript = `try{document.documentElement.classList.toggle("dark",localStorage.getItem("theme")==="dark")}catch{}`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="zh-CN" suppressHydrationWarning>
      <head><script dangerouslySetInnerHTML={{ __html: themeScript }} /></head>
      <body className="flex min-h-dvh flex-col">
        <Header posts={await listPosts()} />
        <main className="flex-1">{children}</main>
        <footer className="shell mt-16 flex justify-between border-t border-line py-8 text-sm text-muted">
          <span>© {new Date().getFullYear()} {site.name}</span>
          <Link href="/about" className="hover:text-ink">关于本站</Link>
        </footer>
      </body>
    </html>
  );
}
