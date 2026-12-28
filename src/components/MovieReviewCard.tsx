import { Fragment } from "react";
import { ArrowUpRight } from "lucide-react";
import type { MovieMeta, PostLanguage } from "../types";
import { StarRating } from "./StarRating";

export interface MovieReviewCardProps {
  movie: MovieMeta;
  language: PostLanguage;
  className?: string;
}

const LABELS: Record<
  PostLanguage,
  {
    originalTitle: string;
    year: string;
    director: string;
    rating: string;
    originalReview: string;
    koreanOnly: string;
    cardLabel: string;
  }
> = {
  en: {
    originalTitle: "Original Title",
    year: "Year",
    director: "Director",
    rating: "Rating",
    originalReview: "Original Review",
    koreanOnly: "Korean only",
    cardLabel: "Film details",
  },
  ko: {
    originalTitle: "원제",
    year: "개봉",
    director: "감독",
    rating: "별점",
    originalReview: "원문",
    koreanOnly: "한국어만",
    cardLabel: "영화 정보",
  },
};

const LABEL_CLASS =
  "shrink-0 whitespace-nowrap font-mono text-[10px] uppercase tracking-[0.18em] text-charcoal/40";

const HANGUL_RE = /[\u3131-\u318E\uAC00-\uD7A3]/;

/**
 * Formats a director name for the active post language.
 * Posts store directors as `한글 (영문/원문)` (e.g. `봉준호 (Bong Joon-ho)`).
 * - KO keeps the full `한글 (영문)` form so readers see both names.
 * - EN extracts the Latin/original name inside the parentheses when the
 *   leading name is Korean, so English posts show only `Bong Joon-ho`.
 * Anything not in that shape is returned unchanged.
 */
export function formatDirectorName(
  director: string,
  language: PostLanguage,
): string {
  const trimmed = director.trim();
  if (language !== "en") return trimmed;
  const withAlias = trimmed.match(/^(.+?)\s*\(([^()]+)\)$/);
  if (!withAlias) return trimmed;
  const [, primary, alias] = withAlias;
  if (HANGUL_RE.test(primary) && !HANGUL_RE.test(alias)) {
    return alias.trim();
  }
  return trimmed;
}

/**
 * Editorial metadata card for Movies posts: original title, release year,
 * director, star rating, and the original Watcha Pedia review link.
 */
export function MovieReviewCard({
  movie,
  language,
  className = "",
}: MovieReviewCardProps) {
  const labels = LABELS[language] ?? LABELS.en;
  const hasRating =
    typeof movie.rating === "number" && Number.isFinite(movie.rating);
  const hasMeta = movie.year !== undefined || Boolean(movie.director);

  return (
    <aside
      aria-label={labels.cardLabel}
      className={`rounded-sm border border-charcoal/10 bg-surface-card px-5 py-4 md:px-6 md:py-5 ${className}`}
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between sm:gap-8">
        {(movie.originalTitle || hasMeta) && (
          <div className="min-w-0 space-y-2">
            {movie.originalTitle && (
              <div className="space-y-1">
                <div className={LABEL_CLASS}>{labels.originalTitle}</div>
                <p className="font-headline text-lg font-medium leading-snug text-charcoal md:text-xl">
                  {movie.originalTitle}
                </p>
              </div>
            )}

            {hasMeta && (
              <dl className="grid grid-cols-[auto_minmax(0,1fr)] items-baseline gap-x-4 gap-y-1.5 text-sm">
                {movie.year !== undefined && (
                  <Fragment>
                    <dt className={LABEL_CLASS}>{labels.year}</dt>
                    <dd className="min-w-0 font-mono text-charcoal/70">
                      {movie.year}
                    </dd>
                  </Fragment>
                )}
                {movie.director && (
                  <Fragment>
                    <dt className={LABEL_CLASS}>{labels.director}</dt>
                    <dd className="min-w-0 break-words text-charcoal/80">
                      {formatDirectorName(movie.director, language)}
                    </dd>
                  </Fragment>
                )}
              </dl>
            )}
          </div>
        )}

        {(hasRating || movie.watchaUrl) && (
          <div className="flex shrink-0 flex-col gap-2.5 sm:items-end">
            {hasRating && (
              <div className="flex items-center gap-2.5">
                <span className={LABEL_CLASS}>{labels.rating}</span>
                <StarRating rating={movie.rating as number} size="md" />
              </div>
            )}
            {movie.watchaUrl && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                <span className={LABEL_CLASS}>{labels.originalReview}</span>
                <a
                  href={movie.watchaUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-sm text-primary underline-offset-4 transition-colors hover:underline"
                >
                  Watcha Pedia
                  <ArrowUpRight
                    className="h-3.5 w-3.5"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </a>
                <span className="font-mono text-[10px] text-charcoal/40">
                  {labels.koreanOnly}
                </span>
              </div>
            )}
          </div>
        )}
      </div>
    </aside>
  );
}

export default MovieReviewCard;
