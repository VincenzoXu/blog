import Article, { articleMetadata } from "@/components/article-page";
import { listPosts } from "@/lib/posts";

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
  return (await listPosts("life")).map(({ slug }) => ({ slug }));
}

export function generateMetadata({ params }: Props) {
  return articleMetadata({ params, section: "life" });
}

export default function Page({ params }: Props) {
  return <Article section="life" params={params} />;
}
