import { useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Pause, Play, Quote, Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type GoogleReview = {
  name: string;
  text: string;
};

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export function GoogleReviews({ reviews }: { reviews: GoogleReview[] }) {
  const [activeIndex, setActiveIndex] = useState(0);
  const [playing, setPlaying] = useState(false);

  // Automatic rotation is opt-in for visitors who prefer reduced motion.
  useEffect(() => {
    setPlaying(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  }, []);

  useEffect(() => {
    if (!playing || reviews.length < 2) return;
    const id = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % reviews.length);
    }, 7000);
    return () => window.clearInterval(id);
  }, [playing, reviews.length]);

  const selectReview = (index: number) => {
    setPlaying(false);
    setActiveIndex(index);
  };

  const showPrevious = () => {
    setPlaying(false);
    setActiveIndex((current) => (current - 1 + reviews.length) % reviews.length);
  };

  const showNext = () => {
    setPlaying(false);
    setActiveIndex((current) => (current + 1) % reviews.length);
  };

  const activeReview = reviews[activeIndex] ?? reviews[0];
  if (!activeReview) return null;

  return (
    <section aria-labelledby="san-antonio-reviews-title" className="cv-auto bg-background py-14 md:py-20">
      <div className="container-x">
        <div className="mx-auto max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-navy/5 px-3 py-1 text-xs font-semibold uppercase tracking-wider text-navy">
            Real Google reviews
          </span>
          <h2 id="san-antonio-reviews-title" className="mt-4 text-3xl text-navy text-balance md:text-5xl">
            San Antonio Reviews
          </h2>
          <p className="mt-4 text-base leading-relaxed text-muted-foreground md:text-lg">
            Hear from local homeowners about their experience with Texas Bath Solutions.
          </p>
        </div>

        <div className="relative mx-auto mt-8 max-w-4xl md:mt-10">
          <div className="overflow-hidden rounded-3xl border border-navy/10 bg-card px-6 py-8 shadow-card sm:px-10 md:px-14 md:py-11">
            <Quote aria-hidden="true" className="mx-auto h-9 w-9 fill-gold/15 text-gold" />
            <div className="mt-5 flex justify-center gap-1" aria-label="5 out of 5 stars">
              {Array.from({ length: 5 }, (_, index) => (
                <Star key={index} aria-hidden="true" className="h-5 w-5 fill-gold text-gold" />
              ))}
            </div>

            <div aria-live={playing ? "off" : "polite"} aria-atomic="true">
              <blockquote className="mx-auto mt-6 max-w-3xl text-center text-lg leading-relaxed text-foreground/90 md:text-xl">
                “{activeReview.text}”
              </blockquote>
              <div className="mt-7 flex items-center justify-center gap-3">
                <span aria-hidden="true" className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-navy text-sm font-bold text-navy-foreground">
                  {initials(activeReview.name)}
                </span>
                <div className="text-left">
                  <cite className="block not-italic font-semibold text-navy">{activeReview.name}</cite>
                  <span className="mt-0.5 block text-sm text-muted-foreground">Google customer review</span>
                </div>
              </div>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={showPrevious}
            aria-label="Previous customer review"
            className="absolute left-0 top-1/2 hidden h-11 w-11 -translate-x-1/2 -translate-y-1/2 rounded-full border-navy/15 bg-background text-navy shadow-card hover:bg-navy/5 md:inline-flex"
          >
            <ChevronLeft className="h-5 w-5" />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={showNext}
            aria-label="Next customer review"
            className="absolute right-0 top-1/2 hidden h-11 w-11 translate-x-1/2 -translate-y-1/2 rounded-full border-navy/15 bg-background text-navy shadow-card hover:bg-navy/5 md:inline-flex"
          >
            <ChevronRight className="h-5 w-5" />
          </Button>
        </div>

        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <div className="flex items-center gap-2 md:hidden">
            <Button type="button" variant="outline" size="icon" onClick={showPrevious} aria-label="Previous customer review" className="h-10 w-10 rounded-full text-navy">
              <ChevronLeft className="h-5 w-5" />
            </Button>
            <Button type="button" variant="outline" size="icon" onClick={showNext} aria-label="Next customer review" className="h-10 w-10 rounded-full text-navy">
              <ChevronRight className="h-5 w-5" />
            </Button>
          </div>

          <div className="flex items-center justify-center gap-1" aria-label="Choose a customer review">
            {reviews.map((review, index) => (
              <Button
                key={review.name}
                type="button"
                variant="ghost"
                onClick={() => selectReview(index)}
                aria-label={`Show review from ${review.name}`}
                aria-current={activeIndex === index ? "true" : undefined}
                className={cn(
                  "h-8 min-w-8 rounded-full p-2 transition-colors",
                  activeIndex === index ? "text-navy hover:bg-navy/5" : "text-navy/40 hover:bg-navy/5 hover:text-navy/70",
                )}
              >
                <span className={cn("block h-2 rounded-full transition-all", activeIndex === index ? "w-6 bg-navy" : "w-2 bg-navy/25")} />
              </Button>
            ))}
          </div>

          <Button type="button" variant="outline" onClick={() => setPlaying((current) => !current)} className="rounded-full border-navy/15 px-4 text-navy hover:bg-navy/5">
            {playing ? <Pause aria-hidden="true" className="h-4 w-4" /> : <Play aria-hidden="true" className="h-4 w-4" />}
            {playing ? "Pause reviews" : "Play reviews"}
          </Button>
        </div>
      </div>
    </section>
  );
}
