import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getPostPage, recentPostSlugs } from "@/lib/site/queries/posts";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { PostView } from "@/components/site/views/PostView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/news/[slug]">;

// Latest 100 posts prebuilt (public prd 9.3); others render on first visit.
// Cache Components needs at least one entry, so an empty site gets a stand-in.
export async function generateStaticParams() {
  const slugs = await recentPostSlugs();
  return (slugs.length ? slugs : ["welcome"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getPostPage(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const { post } = data;
  return buildMetadata({
    title: post.seo_title || pageTitle(post.title, s.site_name),
    description: description(post.meta_description || post.answer_line || post.excerpt, post.title),
    path: paths.post(post.slug),
    canonical: post.canonical_url,
    noindex: post.noindex,
    ogType: "article",
    image: post.og_image,
    fallbackImage: `/og/post/${post.slug}`,
    publishedTime: post.published_at,
    modifiedTime: post.modified_at,
    section: post.category_name,
  });
}

async function PostBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const [data, settings] = await Promise.all([getPostPage(slug), getSettings()]);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.post.body_md, data.post.verdict_md));
  return <PostView data={data} settings={settings} refs={refs} />;
}

export default function PostPage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton />}>
      <PostBody params={params} />
    </Suspense>
  );
}
