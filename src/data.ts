import type {
  MovieMeta,
  MovieImageOrientation,
  Post,
  PostLanguage,
} from "./types";
import fm from "front-matter";
import { marked } from "marked";
import DOMPurify from "dompurify";

const rawModules = import.meta.glob("./content/posts/*.md", {
  query: "?raw",
  import: "default",
  eager: true,
}) as Record<string, string>;

const MOVIE_KEYS = [
  "originalTitle",
  "year",
  "director",
  "rating",
  "watchaUrl",
  "imageOrientation",
] as const;

function trimmedString(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const trimmed = value.trim();
  return trimmed ? trimmed : undefined;
}

function numericValue(value: unknown): number | undefined {
  if (typeof value === "number" && Number.isFinite(value)) return value;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return undefined;
}

/**
 * Reads optional film metadata from a post's frontmatter.
 * Accepts either a nested `movie:` mapping (`movie: { rating: 4.5, ... }`) or
 * flat fields (`rating: 4.5`, `director: ...`) on a Movies post. Engineering
 * posts without these fields get `undefined`, so nothing changes for them.
 */
function parseMovieMeta(data: Record<string, any>): MovieMeta | undefined {
  const nested =
    data.movie && typeof data.movie === "object" && !Array.isArray(data.movie)
      ? (data.movie as Record<string, unknown>)
      : undefined;
  const allowFlat = nested !== undefined || data.category === "Movies";

  const pick = (key: (typeof MOVIE_KEYS)[number]): unknown => {
    const nestedValue = nested?.[key];
    if (nestedValue !== undefined && nestedValue !== null && nestedValue !== "") {
      return nestedValue;
    }
    return allowFlat ? data[key] : undefined;
  };

  const orientation = pick("imageOrientation");
  const imageOrientation: MovieImageOrientation | undefined =
    orientation === "portrait" || orientation === "landscape"
      ? orientation
      : undefined;

  const movie: MovieMeta = {
    originalTitle: trimmedString(pick("originalTitle")),
    year: numericValue(pick("year")),
    director: trimmedString(pick("director")),
    rating: numericValue(pick("rating")),
    watchaUrl: trimmedString(pick("watchaUrl")),
    imageOrientation,
  };

  if (Object.values(movie).every((value) => value === undefined)) {
    return undefined;
  }
  return movie;
}

/** Combines metadata from the EN/KO translations, preferring English values. */
function mergeMovieMeta(
  translations: (Post & { language: PostLanguage })[],
): MovieMeta | undefined {
  const ordered = [
    ...translations.filter((post) => post.language === "en"),
    ...translations.filter((post) => post.language !== "en"),
  ];
  const merged: Record<string, unknown> = {};
  let found = false;

  for (const post of ordered) {
    if (!post.movie) continue;
    found = true;
    for (const key of MOVIE_KEYS) {
      if (merged[key] === undefined && post.movie[key] !== undefined) {
        merged[key] = post.movie[key];
      }
    }
  }

  return found ? (merged as MovieMeta) : undefined;
}

const localizedPosts: (Post & { language: PostLanguage })[] = Object.values(
  rawModules,
).map((raw): Post & { language: PostLanguage } => {
  const parsed = fm(raw);
  const data = parsed.attributes as Record<string, any>;
  const content = parsed.body as string;
  // Convert markdown to HTML, then sanitize before it's ever injected via dangerouslySetInnerHTML
  const contentHtml = DOMPurify.sanitize(marked(content || "") as string);
  const post: Post = {
    id: String(data.id),
    title: String(data.title),
    excerpt: String(data.excerpt || ""),
    content: contentHtml,
    category: data.category as Post["category"],
    // YAML parses bare numbers (e.g. a year tag like `- 2026`) as numbers, so
    // coerce every tag to a string for callers that use string methods.
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    date: String(data.date || ""),
    readTime: String(data.readTime || ""),
    imageUrl: data.imageUrl,
    author: data.author,
    codeBlock: data.codeBlock,
    engagementScore: data.engagementScore,
    recommendedPostIds: (data.recommendedPostIds || []) as string[],
    movie: parseMovieMeta(data),
    translations: {},
  };
  return { ...post, language: data.language === "ko" ? "ko" : "en" };
});

const postsById = new Map<string, (Post & { language: PostLanguage })[]>();
for (const post of localizedPosts) {
  const translations = postsById.get(post.id) ?? [];
  translations.push(post);
  postsById.set(post.id, translations);
}

export const mockPosts: Post[] = Array.from(postsById.values())
  .map((translations) => {
    const englishPost = translations.find((post) => post.language === "en");
    const koreanPost = translations.find((post) => post.language === "ko");
    const defaultPost = englishPost ?? koreanPost ?? translations[0];
    const movie = mergeMovieMeta(translations);

    return {
      ...defaultPost,
      ...(movie ? { movie } : {}),
      translations: Object.fromEntries(
        translations.map(({ language, title, excerpt, content, readTime }) => [
          language,
          { title, excerpt, content, readTime },
        ]),
      ),
    };
  })
  // Newest first, so the homepage's featured and recent lists follow publish date
  .sort((a, b) => b.date.localeCompare(a.date));

export default mockPosts;
