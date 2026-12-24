import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, permanentRedirect } from "next/navigation";
import { listPosts, PAGE_SIZE } from "@/lib/site/queries/posts";
import { getCategories, getSettings } from "@/lib/site/queries/settings";
import { readPage } from "@/lib/site/page-param";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { NewsList } from "@/components/site/views/NewsList";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/category/[slug]">;

export async function generateStaticParams() {
  const cats = await getCategories();
  return (cats.length ? cats.map((c) => c.slug) : ["news"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params, searchParams }: Props): Promise<Metadata> {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const [cats, s] = await Promise.all([getCategories(), getSettings()]);
  const cat = cats.find((c) => c.slug === slug);
  if (!cat) return NOT_FOUND_METADATA;
  const page = readPage(sp.page);
  const n = typeof page === "number" ? page : 1;
  const { total } = await listPosts({ category: slug, limit: 1 });
  return buildMetadata({
    title: pageTitle(`${cat.name} news${n > 1 ? `, page ${n}` : ""}`, s.site_name),
    description: description(cat.description, `The latest ${cat.name.toLowerCase()} stories, each with its sources.`),
    path: paths.category(cat.slug, n),
    noindex: total === 0, // empty category pages stay out of search
  });
}

async function CategoryBody({ params, searchParams }: Props) {
  const [{ slug }, sp] = await Promise.all([params, searchParams]);
  const page = readPage(sp.page);
  if (page === "redirect") permanentRedirect(paths.category(slug));
  if (page === null) notFound();
  const categories = await getCategories();
  const current = categories.find((c) => c.slug === slug);
  if (!current) notFound();
  const { posts, total } = await listPosts({ category: slug, page });
  const pages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  if (page > pages) notFound();
  return <NewsList heading={`${current.name} news`} intro={current.description} posts={posts} page={page} pages={pages} categories={categories} current={current} />;
}

export default function CategoryPage(props: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="list" />}>
      <CategoryBody {...props} />
    </Suspense>
  );
}
