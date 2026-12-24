import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeSanitize, { defaultSchema } from "rehype-sanitize";
import { parseEmbed } from "@/lib/site/embed";
import { REF_RE } from "@/lib/site/refs-shared";
import type { RefMap } from "@/lib/site/types";
import { EmbedFacade } from "./EmbedFacade";
import { YouTubeFacade } from "./YouTubeFacade";

// Strict sanitising (public prd 12): no raw HTML, no images in v1, and
// heading ids kept for anchors.
const schema = {
  ...defaultSchema,
  tagNames: (defaultSchema.tagNames ?? []).filter((t) => !["img", "h1", "h4", "h5", "h6", "input"].includes(t)),
};

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 60);
}

function textOf(node: unknown): string {
  if (!node || typeof node !== "object") return "";
  const n = node as { type?: string; value?: string; children?: unknown[] };
  if (n.type === "text") return n.value ?? "";
  return (n.children ?? []).map(textOf).join("");
}

/** Backslash-escapes Markdown punctuation (CommonMark) so labels stay literal text. */
const escapeMd = (text: string) => text.replace(/[\\`*_{}[\]()<>#+\-.!|~&]/g, "\\$&");

/** "king-2026" → "King 2026", for links whose target isn't published. */
const slugWords = (slug: string) => slug.replace(/-/g, " ").replace(/\b\w/g, (c) => c.toUpperCase());

/**
 * Turns [[type:slug]] / [[type:slug|Label]] into Markdown links for published
 * targets and plain text for the rest, before parsing.
 */
export function applyRefs(md: string, refs: RefMap): string {
  return md.replace(REF_RE, (_all, type: string, slug: string, labelText?: string) => {
    const hit = refs[`${type}:${slug}`];
    const text = escapeMd(labelText?.trim() || hit?.title || slugWords(slug));
    return hit ? `[${text}](${hit.path})` : text;
  });
}

/** Shared Markdown renderer: GFM, embeds for allowlisted URLs alone on a line, internal links. */
export function Markdown({ source, refs = {}, allowlist, embedTitle = "Video", className = "prose-site" }: { source: string; refs?: RefMap; allowlist: string[]; embedTitle?: string; className?: string }) {
  // One registry per render: a repeated heading gets "-1", "-2", ...
  const used = new Set<string>();
  const headingId = (node: unknown) => {
    const base = slugify(textOf(node)) || "section";
    let id = base;
    for (let i = 1; used.has(id); i++) id = `${base}-${i}`;
    used.add(id);
    return id;
  };
  const components: Components = {
    p({ node, children }) {
      const only = node?.children.length === 1 ? node.children[0] : null;
      if (only && only.type === "element" && only.tagName === "a") {
        const href = String(only.properties?.href ?? "");
        if (href === textOf(only)) {
          const embed = parseEmbed(href, allowlist);
          if (embed?.kind === "youtube") {
            return (
              <div className="my-6">
                <YouTubeFacade id={embed.id} title={embedTitle} />
              </div>
            );
          }
          if (embed) return <EmbedFacade kind={embed.kind} src={embed.src} url={embed.url} height={embed.kind === "spotify" ? embed.height : undefined} />;
        }
      }
      return <p>{children}</p>;
    },
    a({ href, children }) {
      const internal = href?.startsWith("/");
      return internal ? <a href={href}>{children}</a> : <a href={href} rel="noopener">{children}</a>;
    },
    h2({ node, children }) {
      return <h2 id={headingId(node)}>{children}</h2>;
    },
    h3({ node, children }) {
      return <h3 id={headingId(node)}>{children}</h3>;
    },
    table({ children }) {
      return (
        <div className="table-wrap" tabIndex={0} role="region" aria-label="Table">
          <table>{children}</table>
        </div>
      );
    },
  };
  return (
    <div className={className}>
      <ReactMarkdown remarkPlugins={[remarkGfm]} rehypePlugins={[[rehypeSanitize, schema]]} components={components}>
        {applyRefs(source, refs)}
      </ReactMarkdown>
    </div>
  );
}

/** Reading time = words / 200, rounded up, at least 1 minute (public prd 12). */
export function readingMinutes(md: string): number {
  const words = md
    .replace(/\[\[[^\]]*\]\]/g, " x ")
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, " $1 ")
    .replace(/https?:\/\/\S+/g, " ")
    .split(/\s+/)
    .filter((w) => /[\p{L}\p{N}]/u.test(w)).length;
  return Math.max(1, Math.ceil(words / 200));
}
