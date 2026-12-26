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
  tracker_intro_md: string | null;
  tracker_updated_at: string | null;
  has_roundup: boolean;
  roundup_intro_md: string | null;
  roundup_updated_at: string | null;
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
  /** Public PRD change S9: optional overrides for the tracker and roundup pages. */
  tracker_seo_title: string | null;
  tracker_meta_description: string | null;
  roundup_seo_title: string | null;
  roundup_meta_description: string | null;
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

// Release coverage views (admin migration 20261226100000_release_coverage.sql).

export type BoxOfficeRow = {
  id: string;
  movie_id: string;
  date: string;
  day_number: number;
  region: string;
  metric: string;
  language_version: string;
  amount: number;
  unit: string;
  kind: string;
  is_cumulative: boolean;
  note: string | null;
  went_live_at: string | null;
  updated_at: string;
  source_id: string;
  source_url: string;
  source_publisher: string;
  source_type: string;
};

export type Review = {
  id: string;
  movie_id: string;
  outlet: string;
  critic_name: string | null;
  url: string;
  published_on: string | null;
  rating_value: number | null;
  rating_scale: number | null;
  /** Video reviews may leave it empty. */
  sentiment: "positive" | "mixed" | "negative" | null;
  verdict_line: string;
  quote: string | null;
  position: number;
  /** Set for video reviews: the line's URL is this YouTube video. */
  youtube_id: string | null;
};

export type OttRelease = {
  id: string;
  movie_id: string;
  movie_slug: string;
  movie_title: string;
  kind: string;
  year: number;
  industry: string;
  poster: Media;
  platform_name: string;
  platform_slug: string;
  release_date: string | null;
  date_precision: "day" | "month" | "tba";
  release_type: string;
  season_number: number | null;
  languages: string[];
  confirmed: boolean;
  note: string | null;
  source_url: string | null;
  source_publisher: string | null;
};

export type Edition = {
  id: string;
  edition_type: "ott_week" | "songs_week" | "releases_month";
  period_start: string;
  title: string;
  slug: string;
  intro_md: string | null;
  published_at: string | null;
  updated_at: string;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  noindex: boolean;
  og_image: Media;
};

export type EditionItem = { edition_id: string; ott_release_id: string | null; song_id: string | null; movie_id: string | null; position: number; note: string | null };

export type SentimentCounts = { positive: number; mixed: number; negative: number; total: number };

// ---------------------------------------------------------------------------
// Discovery (supabase/migrations/20261228100000_discovery.sql in the admin repo)
// ---------------------------------------------------------------------------

export type Mood = {
  id: string;
  slug: string;
  name: string;
  tagline: string | null;
  sort_order: number;
  intro_md: string | null;
  published_at: string | null;
  updated_at: string;
  seo_title: string | null;
  meta_description: string | null;
  canonical_url: string | null;
  noindex: boolean;
  og_image: Media;
};

export type MoodItem = {
  id: string;
  mood_id: string;
  position: number;
  blurb: string;
  is_sponsored: boolean;
  sponsor_name: string | null;
  movie_id: string;
  movie_slug: string;
  movie_title: string;
  year: number;
  kind: string;
  industry: string;
  original_language: string | null;
  languages: string[];
  genres: string[];
  runtime_minutes: number | null;
  certificate: string | null;
  poster: Media;
};

export type Song = {
  id: string;
  slug: string;
  title: string;
  singers: string[];
  composer: string | null;
  lyricist: string | null;
  language: string;
  youtube_video_id: string | null;
  spotify_url: string | null;
  about_md: string | null;
  movie_slug: string | null;
  movie_or_album_title: string | null;
};

export type ChartEntry = {
  chart: string;
  week_start: string;
  position: number;
  previous_position: number | null;
  song_id: string;
  source_url: string;
  source_publisher: string;
};

export type HomepageSlot = {
  slot: "top_story" | "secondary" | "mood_of_day" | "ig_pinned" | "releasing_override";
  post_id: string | null;
  mood_id: string | null;
  movie_id: string | null;
  override_title: string | null;
  position: number;
};

export type Platform = { id: string; name: string; slug: string; website_domain: string | null; sort_order: number; logo: Media };
