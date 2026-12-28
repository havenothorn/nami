/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRoute, Link, useNavigate } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { mockPosts } from "../data";
import { PostCategory } from "../types";
import { Search, Clock, X } from "lucide-react";
import { useState, useMemo, useEffect } from "react";
import { StarRating } from "../components/StarRating";

const CATEGORIES: (PostCategory | "All")[] = [
  "All",
  "Engineering",
  "Essays",
  "Development",
  "Movies",
];

// Number of tags shown before the "+N more" toggle.
const DEFAULT_VISIBLE_TAGS = 8;

function parseCategory(value: unknown): PostCategory | undefined {
  return typeof value === "string" &&
    value !== "All" &&
    CATEGORIES.includes(value as PostCategory | "All")
    ? value
    : undefined;
}

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/explore",
  validateSearch: (search: Record<string, unknown>) => {
    const parsed: { q?: string; category?: PostCategory } = {};
    if (typeof search.q === "string") parsed.q = search.q;
    const category = parseCategory(search.category);
    if (category) parsed.category = category;
    return parsed;
  },
  component: ExplorePage,
});

// Small, quiet note shown only while browsing personal essays.
const ESSAYS_TONE_NOTE =
  "Adapted from personal notes, so some essays keep their candid tone and unfiltered phrasing.";

function ExplorePage() {
  const { q, category } = Route.useSearch();
  const navigate = useNavigate({ from: "/explore" });
  const [searchQuery, setSearchQuery] = useState(q ?? "");
  const [selectedCategory, setSelectedCategory] = useState<
    PostCategory | "All"
  >(() => category ?? "All");
  const [selectedTag, setSelectedTag] = useState<string | null>(null);
  const [showAllTags, setShowAllTags] = useState(false);

  useEffect(() => {
    setSearchQuery(q ?? "");
  }, [q]);

  // Homepage "See all" links open /explore?category=Engineering etc.
  useEffect(() => {
    setSelectedCategory(category ?? "All");
  }, [category]);

  // Tags of the active category, ordered by frequency (alphabetical on ties)
  const categoryTags = useMemo(() => {
    const counts = new Map<string, number>();
    mockPosts.forEach((post) => {
      if (selectedCategory !== "All" && post.category !== selectedCategory) {
        return;
      }
      post.tags.forEach((tag) => {
        counts.set(tag, (counts.get(tag) ?? 0) + 1);
      });
    });
    return Array.from(counts.entries())
      .sort(
        ([tagA, countA], [tagB, countB]) =>
          countB - countA || tagA.localeCompare(tagB),
      )
      .map(([tag]) => tag);
  }, [selectedCategory]);

  // Collapsed by default: top 8 tags, always keeping a selected tag visible
  const visibleTags = useMemo(() => {
    if (showAllTags) return categoryTags;
    const topTags = categoryTags.slice(0, DEFAULT_VISIBLE_TAGS);
    if (
      selectedTag &&
      !topTags.includes(selectedTag) &&
      categoryTags.includes(selectedTag)
    ) {
      return [...topTags, selectedTag];
    }
    return topTags;
  }, [categoryTags, selectedTag, showAllTags]);

  const hiddenTagCount = categoryTags.length - visibleTags.length;
  const hasTagToggle = hiddenTagCount > 0 || showAllTags;

  // Filter posts dynamically in client memory
  const filteredPosts = useMemo(() => {
    return mockPosts.filter((post) => {
      // 1. Category Filter
      if (selectedCategory !== "All" && post.category !== selectedCategory) {
        return false;
      }
      // 2. Tag Filter
      if (selectedTag && !post.tags.includes(selectedTag)) {
        return false;
      }
      // 3. Search Query text check
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchesTitle = post.title.toLowerCase().includes(query);
        const matchesExcerpt = post.excerpt.toLowerCase().includes(query);
        const matchesTags = post.tags.some((t) =>
          t.toLowerCase().includes(query),
        );
        const matchesCategory = post.category.toLowerCase().includes(query);
        return matchesTitle || matchesExcerpt || matchesTags || matchesCategory;
      }
      return true;
    });
  }, [searchQuery, selectedCategory, selectedTag]);

  const selectCategory = (nextCategory: PostCategory | "All") => {
    setSelectedCategory(nextCategory);
    setShowAllTags(false);
    if (
      selectedTag &&
      nextCategory !== "All" &&
      !mockPosts.some(
        (post) =>
          post.category === nextCategory && post.tags.includes(selectedTag),
      )
    ) {
      setSelectedTag(null);
    }
  };

  const resetFilters = () => {
    setSearchQuery("");
    setSelectedCategory("All");
    setSelectedTag(null);
    setShowAllTags(false);
    void navigate({ search: {} });
  };

  const hasActiveFilters =
    selectedCategory !== "All" || selectedTag || searchQuery;

  return (
    <div className="-mt-6 space-y-5 md:mt-0 md:space-y-10">
      {/* Page Title */}
      <div className="space-y-1 max-w-2xl md:space-y-3">
        <div className="text-xs font-mono uppercase tracking-[0.2em] text-charcoal/40">
          Archive
        </div>
        <h1 className="font-headline text-3xl md:text-5xl font-medium text-charcoal">
          Explore
        </h1>
        <p className="hidden md:block font-sans text-sm md:text-base text-charcoal/60">
          Search posts or filter by category and tag.
        </p>
      </div>

      {/* Search */}
      <div className="relative border-b border-charcoal/15 focus-within:border-primary transition-colors">
        <Search
          className="absolute left-0 top-1/2 -translate-y-1/2 text-charcoal/40 w-4 h-4"
          strokeWidth={1.5}
        />
        <input
          type="text"
          placeholder="Search posts..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
          className="w-full bg-transparent pl-7 pr-8 py-2 md:py-3 text-charcoal text-base placeholder-charcoal/35 outline-none"
        />
        {searchQuery && (
          <button
            onClick={() => setSearchQuery("")}
            className="absolute right-0 top-1/2 -translate-y-1/2 text-charcoal/40 hover:text-charcoal transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        )}
      </div>

      {/* Category Tabs */}
      <div className="-mx-6 flex flex-nowrap gap-x-5 overflow-x-auto border-b border-charcoal/10 px-6 pb-3 [scrollbar-width:none] md:mx-0 md:flex-wrap md:gap-x-8 md:gap-y-3 md:overflow-visible md:px-0 md:pb-5 [&::-webkit-scrollbar]:hidden">
        {CATEGORIES.map((tab) => {
          const count =
            tab === "All"
              ? mockPosts.length
              : mockPosts.filter((p) => p.category === tab).length;
          const isSelected = selectedCategory === tab;
          return (
            <button
              key={tab}
              onClick={() => selectCategory(tab)}
              className={`shrink-0 whitespace-nowrap font-headline text-sm tracking-wide pb-1 border-b transition-colors cursor-pointer ${
                isSelected
                  ? "text-primary border-primary"
                  : "text-charcoal/40 border-transparent hover:text-primary"
              }`}
            >
              {tab} <span className="text-xs">({count})</span>
            </button>
          );
        })}
      </div>

      {/* Tag Filters */}
      <div className="flex flex-wrap gap-2 items-center text-sm">
        <span className="font-mono text-xs uppercase tracking-wider text-charcoal/40 mr-1">
          Tags:
        </span>
        {visibleTags.map((tag) => {
          const isSelected = selectedTag === tag;
          return (
            <button
              key={tag}
              onClick={() => setSelectedTag(isSelected ? null : tag)}
              className={`font-mono text-xs px-2 py-1 rounded-sm transition-colors cursor-pointer ${
                isSelected
                  ? "bg-primary text-white"
                  : "bg-primary-container text-primary hover:bg-primary-container/60"
              }`}
            >
              #{tag.toLowerCase()}
            </button>
          );
        })}
        {hasTagToggle && (
          <button
            type="button"
            onClick={() => setShowAllTags((current) => !current)}
            aria-expanded={showAllTags}
            className="font-mono text-xs px-2 py-1 rounded-sm border border-dashed border-charcoal/25 text-charcoal/50 hover:text-primary hover:border-primary transition-colors cursor-pointer whitespace-nowrap"
          >
            {showAllTags ? "Show less" : `+${hiddenTagCount} more`}
          </button>
        )}
        {hasActiveFilters && (
          <button
            onClick={resetFilters}
            className="ml-auto text-xs text-charcoal/40 hover:text-charcoal underline underline-offset-4 transition-colors cursor-pointer"
          >
            Reset
          </button>
        )}
      </div>

      {/* Results */}
      <div className="space-y-1.5">
        <div className="text-sm text-charcoal/40">
          {filteredPosts.length} post{filteredPosts.length === 1 ? "" : "s"} found
        </div>
        {selectedCategory === "Essays" && (
          <p className="text-xs text-charcoal/45 leading-relaxed">
            {ESSAYS_TONE_NOTE}
          </p>
        )}
      </div>

      {filteredPosts.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-10 gap-y-8 md:gap-y-10 border-t border-charcoal/10 pt-5 md:pt-8">
          {filteredPosts.map((post) => (
            <Link
              key={post.id}
              to="/posts/$postId"
              params={{ postId: post.id }}
              className="group flex flex-col justify-between space-y-4"
            >
              <div className="space-y-3">
                <div className="flex justify-between items-center text-xs font-mono uppercase tracking-wider text-charcoal/40">
                  <span className="flex items-center gap-2">
                    {post.category}
                    {post.movie?.rating !== undefined && (
                      <StarRating rating={post.movie.rating} size="sm" />
                    )}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" strokeWidth={1.5} />
                    {post.readTime}
                  </span>
                </div>

                <h3 className="font-headline font-medium text-xl text-charcoal group-hover:text-primary transition-colors leading-snug">
                  {post.title}
                </h3>
                <p className="font-sans text-sm text-charcoal/60 leading-relaxed">
                  {post.excerpt}
                </p>

                <div className="flex flex-wrap gap-2 pt-1">
                  {post.tags.map((tag) => (
                    <span
                      key={tag}
                      onClick={(e) => {
                        e.preventDefault();
                        setSelectedTag(selectedTag === tag ? null : tag);
                      }}
                      className="font-mono text-xs bg-primary-container text-primary px-2 py-1 rounded-sm hover:bg-primary-container/60 transition-colors cursor-pointer"
                    >
                      #{tag.toLowerCase()}
                    </span>
                  ))}
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-charcoal/40">
                <span>{post.author.name}</span>
                <span>{post.date}</span>
              </div>
            </Link>
          ))}
        </div>
      ) : (
        <div className="text-center py-16 space-y-3 border-t border-charcoal/10">
          <h3 className="font-headline text-xl font-medium text-charcoal">
            No posts found
          </h3>
          <p className="font-sans text-sm text-charcoal/50 max-w-sm mx-auto">
            Try resetting your filters or searching a different keyword.
          </p>
          <button
            onClick={resetFilters}
            className="text-sm text-charcoal border-b border-charcoal pb-0.5 hover:text-charcoal/60 hover:border-charcoal/60 transition-colors cursor-pointer"
          >
            Show all posts
          </button>
        </div>
      )}
    </div>
  );
}
