/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { createRoute, Link } from "@tanstack/react-router";
import { Route as rootRoute } from "./__root";
import { mockPosts } from "../data";
import { Clock, ArrowRight, Eye } from "lucide-react";
import type { Post, PostCategory } from "../types";
import { StarRating } from "../components/StarRating";
import { motion } from "motion/react";
import { useEffect, useState } from "react";
import { database } from "../firebase";
import { onValue, ref } from "firebase/database";

export const Route = createRoute({
  getParentRoute: () => rootRoute,
  path: "/",
  component: HomePage,
});

// Hero post id — change this single line to feature another post.
// Falls back to the newest post when the id is not found.
const FEATURED_POST_ID = "whimsy-components";

// Number of latest posts shown in each category section.
const SECTION_POST_COUNT = 3;

function HomePage() {
  const [today] = useState(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [dailyVisitors, setDailyVisitors] = useState<number | null>(null);
  const [totalVisitors, setTotalVisitors] = useState<number | null>(null);
  const [visitorsUnavailable, setVisitorsUnavailable] = useState(false);

  useEffect(() => {
    const unsubscribeDaily = onValue(
      ref(database, `dailyUniqueVisitors/${today}`),
      (snapshot) => {
        setDailyVisitors(snapshot.exists() ? (snapshot.val() as number) : 0);
        setVisitorsUnavailable(false);
      },
      () => setVisitorsUnavailable(true),
    );
    const unsubscribeTotal = onValue(
      ref(database, "totalUniqueVisitors"),
      (snapshot) => {
        setTotalVisitors(snapshot.exists() ? (snapshot.val() as number) : 0);
        setVisitorsUnavailable(false);
      },
      () => setVisitorsUnavailable(true),
    );

    return () => {
      unsubscribeDaily();
      unsubscribeTotal();
    };
  }, [today]);

  // Featured post is set by FEATURED_POST_ID (newest post if not found)
  const featuredPost =
    mockPosts.find((p: Post) => p.id === FEATURED_POST_ID) || mockPosts[0];

  // Latest posts of one category, excluding the featured post (mockPosts is newest first)
  const sectionPosts = (category: PostCategory) =>
    mockPosts
      .filter((p: Post) => p.category === category && p.id !== featuredPost.id)
      .slice(0, SECTION_POST_COUNT);

  const categoryCount = (category: PostCategory) =>
    mockPosts.filter((p: Post) => p.category === category).length;

  const engineeringPosts = sectionPosts("Engineering");
  const moviePosts = sectionPosts("Movies");
  const essayPosts = sectionPosts("Essays");

  return (
    <div className="space-y-20">
      {/* 1. Intro */}
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.4 }}
        className="max-w-2xl space-y-5"
      >
        <div className="text-xs font-mono uppercase tracking-[0.2em] text-charcoal/40">
          Introduction
        </div>
        <h1 className="font-headline text-4xl md:text-5xl font-medium text-charcoal leading-[1.1]">
          Hi, I'm Nami. Welcome to my corner of the web.
        </h1>
        <p className="font-sans text-base text-charcoal/70 leading-relaxed">
          This is a small log where I write about frontend development, the
          films I watch, and everyday things worth writing down.
        </p>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-charcoal/40">
          <span>{mockPosts.length} posts published</span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1">
            <Eye className="h-3 w-3" strokeWidth={1.5} />
            {visitorsUnavailable
              ? "Visits unavailable"
              : totalVisitors === null || dailyVisitors === null
                ? "Loading visitor counts…"
                : `${totalVisitors.toLocaleString()} total visitors · ${dailyVisitors.toLocaleString()} today`}
          </span>
        </div>
      </motion.section>

      {/* 2. Featured Article */}
      <section className="space-y-5">
        <h2 className="font-headline text-sm uppercase tracking-[0.2em] text-charcoal/40">
          Featured
        </h2>

        <Link
          to="/posts/$postId"
          params={{ postId: featuredPost.id }}
          className="group grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-10 border-t border-charcoal/10 pt-6"
        >
          {featuredPost.imageUrl && (
            <div className="min-h-[220px] lg:min-h-[340px] overflow-hidden bg-primary-container/40">
              <img
                src={featuredPost.imageUrl}
                alt={featuredPost.title}
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover grayscale-[15%] transition-transform duration-500 group-hover:scale-[1.02]"
              />
            </div>
          )}

          <div className="flex flex-col justify-center space-y-4">
            <div className="flex flex-wrap gap-2 text-xs font-mono uppercase tracking-wider text-primary">
              {featuredPost.tags.map((tag: string) => (
                <span key={tag} className="bg-primary-container px-2 py-1 rounded-sm">
                  #{tag.toLowerCase()}
                </span>
              ))}
            </div>

            <h3 className="font-headline text-2xl md:text-3xl font-medium text-charcoal leading-snug group-hover:text-primary transition-colors">
              {featuredPost.title}
            </h3>

            <p className="font-sans text-sm md:text-base text-charcoal/60 leading-relaxed line-clamp-3">
              {featuredPost.excerpt}
            </p>

            <div className="flex items-center justify-between pt-2 text-sm text-charcoal/40">
              <div className="flex flex-wrap items-center gap-2">
                {featuredPost.movie?.rating !== undefined && (
                  <StarRating rating={featuredPost.movie.rating} size="sm" />
                )}
                <span>
                  {featuredPost.author.name} · {featuredPost.date} ·{" "}
                  {featuredPost.readTime}
                </span>
              </div>
              <ArrowRight
                className="w-4 h-4 transition-transform group-hover:translate-x-1"
                strokeWidth={1.5}
              />
            </div>
          </div>
        </Link>
      </section>

      {/* 3. Engineering */}
      <section className="space-y-5">
        <SectionHeader
          title="Engineering"
          category="Engineering"
          count={categoryCount("Engineering")}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-charcoal/10 pt-6">
          {engineeringPosts.map((post: Post) => (
            <Link
              key={post.id}
              to="/posts/$postId"
              params={{ postId: post.id }}
              className="group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-charcoal/40">
                  <Clock className="w-3 h-3" strokeWidth={1.5} />
                  {post.readTime}
                </div>

                <h3 className="font-headline font-medium text-lg text-charcoal group-hover:text-primary transition-colors leading-snug">
                  {post.title}
                </h3>

                <p className="font-sans text-sm text-charcoal/60 leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
              </div>

              <div className="flex items-center justify-between font-mono text-xs uppercase tracking-wider text-charcoal/40">
                <span>{post.date}</span>
                <ArrowRight
                  className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
                  strokeWidth={1.5}
                />
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* 4. Movies */}
      <section className="space-y-5">
        <SectionHeader
          title="Movies"
          category="Movies"
          count={categoryCount("Movies")}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-charcoal/10 pt-6">
          {moviePosts.map((post: Post) => (
            <Link
              key={post.id}
              to="/posts/$postId"
              params={{ postId: post.id }}
              className="group flex flex-col gap-3"
            >
              <div className="relative aspect-[16/10] w-full overflow-hidden bg-primary-container/30">
                {post.imageUrl ? (
                  <img
                    src={post.imageUrl}
                    alt={post.title}
                    loading="lazy"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className={`h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03] ${
                      post.movie?.imageOrientation === "portrait"
                        ? "object-top"
                        : ""
                    }`}
                  />
                ) : (
                  <div className="flex h-full w-full items-center justify-center font-headline text-sm uppercase tracking-[0.2em] text-primary/40">
                    Movies
                  </div>
                )}
                {post.movie?.rating !== undefined && (
                  <div className="absolute bottom-2.5 left-2.5">
                    <StarRating rating={post.movie.rating} size="sm" />
                  </div>
                )}
              </div>

              <div className="flex items-center justify-between text-xs font-mono uppercase tracking-wider text-charcoal/40">
                <span className="flex items-center gap-1">
                  <Clock className="w-3 h-3" strokeWidth={1.5} />
                  {post.readTime}
                </span>
                <span>{post.date}</span>
              </div>

              <h3 className="font-headline font-medium text-lg text-charcoal group-hover:text-primary transition-colors leading-snug line-clamp-2">
                {post.title}
              </h3>

              <p className="font-sans text-sm text-charcoal/60 leading-relaxed line-clamp-2">
                {post.excerpt}
              </p>
            </Link>
          ))}
        </div>
      </section>

      {/* 5. Essays */}
      <section className="space-y-5">
        <SectionHeader
          title="Essays"
          category="Essays"
          count={categoryCount("Essays")}
        />

        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 border-t border-charcoal/10 pt-6">
          {essayPosts.map((post: Post) => (
            <Link
              key={post.id}
              to="/posts/$postId"
              params={{ postId: post.id }}
              className="group flex flex-col justify-between gap-5"
            >
              <div className="space-y-3">
                <div className="flex items-center gap-1 text-xs font-mono uppercase tracking-wider text-charcoal/40">
                  <Clock className="w-3 h-3" strokeWidth={1.5} />
                  {post.readTime}
                </div>

                <h3 className="font-headline font-medium text-xl text-charcoal group-hover:text-primary transition-colors leading-snug">
                  {post.title}
                </h3>

                <p className="font-sans text-sm text-charcoal/60 leading-relaxed line-clamp-3">
                  {post.excerpt}
                </p>
              </div>

              <span className="font-mono text-xs uppercase tracking-wider text-charcoal/40">
                {post.date}
              </span>
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}

function SectionHeader({
  title,
  category,
  count,
}: {
  title: string;
  category: PostCategory;
  count: number;
}) {
  return (
    <div className="flex items-baseline justify-between gap-4">
      <h2 className="font-headline text-sm uppercase tracking-[0.2em] text-charcoal/40">
        {title}
      </h2>

      <Link
        to="/explore"
        search={{ category }}
        className="group flex items-center gap-1 text-sm text-charcoal/50 hover:text-primary transition-colors whitespace-nowrap"
      >
        See all {count}
        <ArrowRight
          className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1"
          strokeWidth={1.5}
        />
      </Link>
    </div>
  );
}
