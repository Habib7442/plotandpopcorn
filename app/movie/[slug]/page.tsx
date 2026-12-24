import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMoviePage, nearReleaseMovieSlugs } from "@/lib/site/queries/movies";
import { getSettings } from "@/lib/site/queries/settings";
import { findRefs, resolveRefs } from "@/lib/site/queries/refs";
import { paths } from "@/lib/site/paths";
import { buildMetadata, description, NOT_FOUND_METADATA, pageTitle } from "@/lib/site/seo";
import { MovieView } from "@/components/site/views/MovieView";
import { PageSkeleton } from "@/components/site/PageSkeleton";

type Props = PageProps<"/movie/[slug]">;

export async function generateStaticParams() {
  const slugs = await nearReleaseMovieSlugs();
  return (slugs.length ? slugs : ["welcome"]).map((slug) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const [data, s] = await Promise.all([getMoviePage(slug), getSettings()]);
  if (!data) return NOT_FOUND_METADATA;
  const m = data.movie;
  return buildMetadata({
    title: m.seo_title || pageTitle(`${m.title} (${m.year}): release date, cast, where to watch`, s.site_name),
    description: description(m.meta_description || m.synopsis_md, `${m.title} (${m.year}): release date, cast and where to watch in India.`),
    path: paths.movie(m.slug),
    canonical: m.canonical_url,
    noindex: m.noindex,
    ogType: "video.movie",
    image: m.og_image,
    fallbackImage: `/og/movie/${m.slug}`,
  });
}

async function MovieBody({ params }: Pick<Props, "params">) {
  const { slug } = await params;
  const data = await getMoviePage(slug);
  if (!data) notFound();
  const refs = await resolveRefs(findRefs(data.movie.synopsis_md, data.movie.verdict_md));
  return <MovieView data={data} refs={refs} />;
}

export default function MoviePage({ params }: Props) {
  return (
    <Suspense fallback={<PageSkeleton variant="movie" />}>
      <MovieBody params={params} />
    </Suspense>
  );
}
