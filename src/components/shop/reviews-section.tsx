"use client";

import { useState } from "react";
import { CheckCircle2, Loader2, Star, ThumbsUp } from "lucide-react";
import { toast } from "sonner";
import { Rating } from "@/components/ui/rating";
import { cn, formatDate, initials } from "@/lib/utils";
import type { Review } from "@/lib/types";

export function ReviewsSection({
  productId,
  reviews,
  ratingAvg,
  ratingCount,
  breakdown,
  isLoggedIn,
  userName,
}: {
  productId: number;
  reviews: Review[];
  ratingAvg: number;
  ratingCount: number;
  breakdown: Array<{ star: number; count: number }>;
  isLoggedIn: boolean;
  userName?: string;
}) {
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({ rating: 5, title: "", body: "", authorName: userName ?? "" });
  const [submitting, setSubmitting] = useState(false);
  const [visible, setVisible] = useState(4);

  const total = breakdown.reduce((sum, item) => sum + item.count, 0) || ratingCount;

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    setSubmitting(true);
    try {
      const response = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          rating: form.rating,
          title: form.title || undefined,
          body: form.body,
          authorName: form.authorName || "Morgan Deals customer",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error ?? "Could not submit review");
      toast.success("Review submitted", { description: "It will appear once approved by our team." });
      setShowForm(false);
      setForm({ rating: 5, title: "", body: "", authorName: userName ?? "" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not submit review");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <section id="reviews" className="scroll-mt-28">
      <div className="grid gap-8 lg:grid-cols-[300px_1fr]">
        <div>
          <h2 className="font-display text-xl font-extrabold text-ink-900">Ratings &amp; reviews</h2>
          <div className="mt-4 rounded-2xl border border-ink-100 bg-white p-5 text-center">
            <p className="font-display text-[42px] font-extrabold leading-none text-ink-900">
              {ratingAvg.toFixed(1)}
            </p>
            <div className="mt-2 flex justify-center">
              <Rating value={ratingAvg} size={16} showValue={false} />
            </div>
            <p className="mt-1.5 text-[12px] text-ink-400">
              Based on {ratingCount.toLocaleString()} verified ratings
            </p>

            <div className="mt-4 space-y-1.5">
              {breakdown.map((row) => (
                <div key={row.star} className="flex items-center gap-2">
                  <span className="w-8 text-right text-[11px] font-medium text-ink-500">{row.star}★</span>
                  <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-ink-100">
                    <div
                      className="h-full rounded-full bg-amber-400"
                      style={{ width: `${total ? (row.count / total) * 100 : 0}%` }}
                    />
                  </div>
                  <span className="w-7 text-left text-[11px] text-ink-400">{row.count}</span>
                </div>
              ))}
            </div>

            <button onClick={() => setShowForm((value) => !value)} className="btn btn-outline btn-md mt-5 w-full">
              {showForm ? "Close form" : "Write a review"}
            </button>
          </div>
        </div>

        <div>
          {showForm && (
            <form onSubmit={submit} className="mb-5 rounded-2xl border border-ink-100 bg-white p-5 shadow-card">
              <h3 className="font-display text-base font-bold text-ink-900">Share your experience</h3>
              <p className="mt-0.5 text-[12px] text-ink-400">
                {isLoggedIn ? "Your review will be linked to your account." : "Reviews are published after moderation."}
              </p>

              <div className="mt-4">
                <span className="label">Your rating</span>
                <div className="flex gap-1">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setForm({ ...form, rating: star })}
                      aria-label={`${star} star${star > 1 ? "s" : ""}`}
                      className="p-0.5"
                    >
                      <Star
                        className={cn(
                          "h-6 w-6 transition-colors",
                          star <= form.rating ? "text-amber-400" : "text-ink-200",
                        )}
                        fill={star <= form.rating ? "currentColor" : "none"}
                      />
                    </button>
                  ))}
                </div>
              </div>

              {!isLoggedIn && (
                <div className="mt-3">
                  <label className="label" htmlFor="authorName">
                    Your name
                  </label>
                  <input
                    id="authorName"
                    value={form.authorName}
                    onChange={(event) => setForm({ ...form, authorName: event.target.value })}
                    className="input"
                    placeholder="e.g. Ama Boateng"
                    required
                  />
                </div>
              )}

              <div className="mt-3">
                <label className="label" htmlFor="reviewTitle">
                  Title <span className="font-normal text-ink-400">(optional)</span>
                </label>
                <input
                  id="reviewTitle"
                  value={form.title}
                  onChange={(event) => setForm({ ...form, title: event.target.value })}
                  className="input"
                  placeholder="Great value for money"
                />
              </div>

              <div className="mt-3">
                <label className="label" htmlFor="reviewBody">
                  Your review
                </label>
                <textarea
                  id="reviewBody"
                  value={form.body}
                  onChange={(event) => setForm({ ...form, body: event.target.value })}
                  className="input h-28 resize-none py-2.5"
                  placeholder="What did you like or dislike? How was the delivery?"
                  required
                  minLength={10}
                />
              </div>

              <div className="mt-4 flex gap-2">
                <button type="submit" disabled={submitting} className="btn btn-primary btn-md">
                  {submitting && <Loader2 className="h-4 w-4 animate-spin" />} Submit review
                </button>
                <button type="button" onClick={() => setShowForm(false)} className="btn btn-outline btn-md">
                  Cancel
                </button>
              </div>
            </form>
          )}

          <div className="space-y-3">
            {reviews.length === 0 && (
              <p className="rounded-2xl border border-dashed border-ink-200 p-8 text-center text-sm text-ink-400">
                No reviews yet — be the first to review this product.
              </p>
            )}
            {reviews.slice(0, visible).map((review) => (
              <article key={review.id} className="rounded-2xl border border-ink-100 bg-white p-4">
                <div className="flex items-start gap-3">
                  <span className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-ink-100 text-[11px] font-bold text-ink-600">
                    {initials(review.author_name.split(" ")[0], review.author_name.split(" ")[1])}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-[13px] font-semibold text-ink-900">{review.author_name}</p>
                      {review.verified_purchase === 1 && (
                        <span className="flex items-center gap-1 rounded-full bg-mint-50 px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-mint-700">
                          <CheckCircle2 className="h-2.5 w-2.5" /> Verified purchase
                        </span>
                      )}
                      <span className="text-[11px] text-ink-400">{formatDate(review.created_at)}</span>
                    </div>
                    <div className="mt-1">
                      <Rating value={review.rating} size={12} showValue={false} />
                    </div>
                    {review.title && <p className="mt-2 text-[13px] font-bold text-ink-900">{review.title}</p>}
                    <p className="mt-1 text-[13px] leading-6 text-ink-600">{review.body}</p>
                    <button className="mt-2 flex items-center gap-1.5 text-[11.5px] text-ink-400 hover:text-ink-700">
                      <ThumbsUp className="h-3 w-3" /> Helpful ({review.helpful_count})
                    </button>
                  </div>
                </div>
              </article>
            ))}
            {visible < reviews.length && (
              <button onClick={() => setVisible((value) => value + 6)} className="btn btn-outline btn-md w-full">
                Load more reviews
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
