// Row shapes of the `site` views (supabase/migrations/20261224130000_site_read_layer.sql
// in the admin repo). Preview loaders return the same shapes from base tables.

export type Media = {
  url: string;
  width: number;
  height: number;
  alt: string;
  caption: string | null;
  credit: string | null;
  origin: "own_made" | "licensed" | "press_kit" | "official_social";
} | null;

export type Settings = {
  site_name: string;
  tagline: string | null;
  site_url: string | null;
  default_author_name: string;
  default_ai_note: string;
  enabled_languages: string[];
  embed_allowlist: string[];
  takedown_email: string | null;
  social_links: Record<string, string>;
};

export type Category = { id: string; name: string; slug: string; description: string | null; sort_order: number };

export type Post = {
  id: string;
  slug: string;
  title: string;
  answer_line: string | null;
  excerpt: string | null;
  body_md: string;
  top_embed_url: string | null;
  language: string;
  featured: boolean;
  author_name: string;
  verdict_md: string | null;
  where_to_watch_note: string | null;
  ai_assisted: boolean;
  ai_note: string | null;
  published_at: string | null;
  modified_at: string | null;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  schema_type: string;
  noindex: boolean;
  category_slug: string;
  category_name: string;
  cover: Media;
  og_image: Media;
};

export type PostCardData = Pick<Post, "id" | "slug" | "title" | "answer_line" | "published_at" | "category_slug" | "category_name" | "cover" | "featured"> & {
  movie?: { slug: string; title: string } | null;
};

export type PostSource = {
  position: number;
  claim: string;
  checked_on: string;
  url: string;
  publisher: string;
  page_title: string | null;
  source_type: string;
  archived_url: string | null;
};

export type Movie = {
  id: string;
  slug: string;
  title: string;
  original_title: string | null;
  kind: string;
  year: number;
  industry: string;
  original_language: string;
  languages: string[];
  genres: string[];
  synopsis_md: string | null;
  release_date_india: string | null;
  release_date_precision: string;
  release_status: string;
  runtime_minutes: number | null;
  certificate: string | null;
  season_count: number | null;
  production_houses: string[];
  trailer_youtube_id: string | null;
  official_links: Record<string, string>;
  verdict_md: string | null;
  has_tracker: boolean;
  has_roundup: boolean;
  published_at: string | null;
  modified_at: string | null;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  schema_type: string;
  noindex: boolean;
  poster: Media;
  backdrop: Media;
  og_image: Media;
};

export type MovieCardData = Pick<Movie, "id" | "slug" | "title" | "year" | "kind" | "industry" | "release_status" | "release_date_india" | "release_date_precision" | "poster">;

export type MovieSource = { field: string; claim: string; checked_on: string; position: number; url: string; publisher: string; source_type: string };

export type Credit = {
  movie_id: string;
  movie_slug: string;
  movie_title: string;
  year: number;
  kind: string;
  release_date_india: string | null;
  release_status: string;
  person_id: string;
  person_name: string;
  person_slug: string | null;
  role: string;
  character_name: string | null;
  billing_order: number;
};

export type Availability = {
  movie_id: string;
  type: string;
  region: string;
  title_url: string | null;
  verified_on: string;
  platform_name: string | null;
  platform_slug: string | null;
  platform_domain: string | null;
  platform_logo: Media;
  source_url: string | null;
  source_publisher: string | null;
};

export type Person = {
  id: string;
  slug: string;
  name: string;
  also_known_as: string[];
  short_bio_md: string | null;
  official_links: Record<string, string>;
  published_at: string | null;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  noindex: boolean;
  image: Media;
  og_image: Media;
};

export type Correction = { id: string; entity_type: string; entity_id: string; note: string; created_at: string; entity_slug: string | null; entity_title: string | null };

/** Internal [[type:slug]] links resolved before rendering Markdown. */
export type RefMap = Record<string, { title: string; path: string }>;
