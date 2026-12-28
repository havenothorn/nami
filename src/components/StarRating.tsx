import { Star } from "lucide-react";

export interface StarRatingProps {
  /** Numeric rating, 0–5, supporting 0.5 increments. */
  rating: number;
  /** `sm`: compact badge for list cards. `md`: full stars for the review card. */
  size?: "sm" | "md";
  /** Whether to print the numeric value next to the stars. */
  showValue?: boolean;
  className?: string;
}

const MAX_RATING = 5;

function clampRating(rating: number): number {
  if (!Number.isFinite(rating)) return 0;
  return Math.min(MAX_RATING, Math.max(0, rating));
}

/** Ratio of each star that should be filled: 0, 0.5, or 1. */
function fillRatio(rating: number, index: number): number {
  const stepped = Math.round(rating * 2) / 2;
  return Math.min(1, Math.max(0, stepped - index));
}

/**
 * Star rating in the Nami's Log cobalt palette (`text-primary`: #0047AB in
 * light mode, #8ab4ff in dark). Half stars are drawn by clipping a filled
 * lucide Star over an outline.
 */
export function StarRating({
  rating,
  size = "md",
  showValue = true,
  className = "",
}: StarRatingProps) {
  const value = clampRating(rating);
  const formatted = value.toFixed(1);
  const label = `Rating: ${formatted} out of ${MAX_RATING}`;

  if (size === "sm") {
    return (
      <span
        role="img"
        aria-label={label}
        className={`inline-flex items-center gap-1 rounded-sm bg-primary-container px-1.5 py-0.5 font-mono text-[11px] leading-none text-primary ${className}`}
      >
        <Star
          className="block h-3 w-3 shrink-0"
          fill="currentColor"
          strokeWidth={1.5}
          aria-hidden="true"
        />
        {showValue && (
          <span
            className="inline-block leading-none tabular-nums translate-y-[1.5px]"
            aria-hidden="true"
          >
            {formatted}
          </span>
        )}
      </span>
    );
  }

  return (
    <span
      role="img"
      aria-label={label}
      className={`inline-flex items-center gap-2 ${className}`}
    >
      <span
        className="inline-flex items-center gap-0.5 text-primary"
        aria-hidden="true"
      >
        {Array.from({ length: MAX_RATING }, (_, index) => {
          const fill = fillRatio(value, index);
          return (
            <span
              key={index}
              className="relative inline-flex h-4 w-4 shrink-0"
            >
              <Star
                className="h-4 w-4 text-charcoal/20"
                strokeWidth={1.5}
                aria-hidden="true"
              />
              {fill > 0 && (
                <span
                  className="absolute inset-y-0 left-0 overflow-hidden"
                  style={{ width: `${fill * 100}%` }}
                  aria-hidden="true"
                >
                  <Star
                    className="block h-4 w-4 max-w-none"
                    fill="currentColor"
                    strokeWidth={1.5}
                    aria-hidden="true"
                  />
                </span>
              )}
            </span>
          );
        })}
      </span>
      {showValue && (
        <span
          className="inline-flex items-baseline font-mono text-sm leading-none tabular-nums translate-y-[1.5px]"
          aria-hidden="true"
        >
          <span className="font-medium text-primary">{formatted}</span>
          <span className="text-charcoal/40"> / {MAX_RATING.toFixed(1)}</span>
        </span>
      )}
    </span>
  );
}

export default StarRating;
