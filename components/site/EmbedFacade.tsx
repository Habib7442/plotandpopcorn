"use client";

import { useState } from "react";

const NAME = { instagram: "Instagram", x: "X", spotify: "Spotify" } as const;

/**
 * Instagram, X and Spotify: a card with a "Show" button; the platform's
 * iframe loads only on tap. The link to the original is always visible.
 */
export function EmbedFacade({ kind, src, url, height }: { kind: keyof typeof NAME; src: string; url: string; height?: number }) {
  const [open, setOpen] = useState(false);
  const name = NAME[kind];
  const h = height ?? (kind === "instagram" ? 620 : kind === "x" ? 520 : 352);
  return (
    <div className="my-6 rounded-xl border border-border bg-surface p-4">
      {open ? (
        <iframe src={src} title={`Post from ${name}`} loading="lazy" style={{ height: h }} className="w-full rounded-lg border-0 bg-white" allow="encrypted-media" />
      ) : (
        <button type="button" onClick={() => setOpen(true)} className="inline-flex min-h-11 items-center rounded-full bg-accent px-5 font-semibold text-accent-fg">
          {kind === "spotify" ? "Play on Spotify here" : `Show post from ${name}`}
        </button>
      )}
      <p className="mt-2 text-sm">
        <a href={url} rel="noopener" className="text-link underline">
          Open on {name}
          <span className="sr-only"> (opens external site)</span>
        </a>
      </p>
    </div>
  );
}
