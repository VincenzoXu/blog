import Link from "next/link";

export default function NotFound() {
  return (
    <div className="reading text-center">
      <h1 className="mb-6 text-3xl font-bold">404 · 没有找到页面</h1>
      <Link href="/" className="text-accent">
        返回首页
      </Link>
    </div>
  );
}
