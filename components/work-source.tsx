import { ArrowUpRight } from "lucide-react";
import type { Post } from "@/lib/posts";

export function WorkSource({ post }: { post: Post }) {
  if (!post.source) return null;
  return (
    <a
      className="inline-flex min-h-9 items-center gap-1 text-sm text-muted hover:text-accent hover:underline underline-offset-4"
      href={post.source.url}
      target="_blank"
      rel="noopener noreferrer"
    >
      {post.source.label}
      <ArrowUpRight size={15} aria-hidden />
      <span className="sr-only">（{post.work ?? post.title}，在新窗口打开）</span>
    </a>
  );
}
