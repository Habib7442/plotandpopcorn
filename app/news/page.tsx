import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { listPosts, PAGE_SIZE } from "@/lib/site/queries/posts";
import { getCategories, getSettings } from "@/lib/site/queries/settings";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { buildMetadata, pageTitle } from "@/lib/site/seo";
import { NewsList } from "@/components/site/views/NewsList";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/news">;

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const page = readPage((await searchParams).page);
  const s = await getSettings();
  const n = typeof page === "number" ? page : 1;
  return buildMetadata({
    title: pageTitle(n > 1 ? `Latest news, page ${n}` : "Latest news", s.site_name),
    description: "The latest checked entertainment news from Bollywood, South Indian cinema, Hollywood and OTT, with sources on every story.",
    path: paths.news(n), // self-canonical on every page number
  });
}

async function NewsBody({ searchParams }: Pick<Props, "searchParams">) {
  const page = readPage((await searchParams).page);
  if (page === "redirect") permanentRedirect(paths.news());
  if (page === null) notFound();
  const [{ posts, total }, categories] = await Promise.all([listPosts({ page }), getCategories()]);
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > pages) notFound();
  return <NewsList heading="Latest entertainment news" posts={posts} page={page} pages={pages} categories={categories} />;
}

export default function NewsPage({ searchParams }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <NewsBody searchParams={searchParams} />
    </Suspense>
  );
}
