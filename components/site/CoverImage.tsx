import Image from "next/image";
import type { Media } from "@/lib/site/types";

/** Sanity image with a sized URL for next/image. */
export function sanitySrc(url: string, width: number) {
  const u = new URL(url);
  u.searchParams.set("auto", "format");
  u.searchParams.set("fit", "max");
  if (!u.searchParams.has("w")) u.searchParams.set("w", String(width));
  return u.toString();
}

/**
 * Fixed-ratio image (public prd 10, 15.3). Licensed and press-kit images show
 * their credit underneath when `credit` is on.
 */
export function CoverImage({
  media,
  sizes,
  priority = false,
  ratio = "16/9",
  credit = false,
  className = "",
}: {
  media: NonNullable<Media>;
  sizes: string;
  priority?: boolean;
  ratio?: "16/9" | "2/3" | "1/1";
  credit?: boolean;
  className?: string;
}) {
  const showCredit = credit && media.credit && (media.origin === "licensed" || media.origin === "press_kit");
  return (
    <figure className={className}>
      <div className="relative w-full overflow-hidden rounded-lg bg-surface-2" style={{ aspectRatio: ratio }}>
        <Image
          src={media.url}
          alt={media.alt}
          fill
          sizes={sizes}
          priority={priority}
          fetchPriority={priority ? "high" : undefined}
          className="object-cover"
        />
      </div>
      {(showCredit || (credit && media.caption)) && (
        <figcaption className="mt-1.5 text-sm text-muted">
          {credit && media.caption}
          {showCredit && <span>{media.caption ? " · " : ""}Image: {media.credit}</span>}
        </figcaption>
      )}
    </figure>
  );
}
