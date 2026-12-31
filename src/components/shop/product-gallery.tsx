"use client";

import Image from "next/image";
import { useState } from "react";
import { ChevronLeft, ChevronRight, Expand, X } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, name, badge }: { images: string[]; name: string; badge?: string | null }) {
  const gallery = images.length > 0 ? images : ["/images/placeholder.png"];
  const [active, setActive] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  function move(direction: 1 | -1) {
    setActive((current) => (current + direction + gallery.length) % gallery.length);
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="group relative aspect-square w-full overflow-hidden rounded-2xl border border-ink-100 bg-white">
        <Image
          src={gallery[active]}
          alt={`${name} — view ${active + 1}`}
          fill
          priority
          sizes="(max-width: 1024px) 100vw, 560px"
          className="object-contain p-6 transition-transform duration-500 group-hover:scale-[1.04]"
        />
        {badge && (
          <span className="absolute left-4 top-4 rounded-lg bg-brand-500 px-2.5 py-1.5 text-[11px] font-extrabold uppercase tracking-wide text-white">
            {badge}
          </span>
        )}
        <button
          onClick={() => setZoomOpen(true)}
          className="absolute right-3 top-3 grid h-9 w-9 place-items-center rounded-full bg-white/90 text-ink-600 shadow-sm backdrop-blur transition-all hover:scale-105 hover:text-brand-600"
          aria-label="Zoom image"
        >
          <Expand className="h-4 w-4" />
        </button>
        {gallery.length > 1 && (
          <>
            <button
              onClick={() => move(-1)}
              aria-label="Previous image"
              className="absolute left-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-700 opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              onClick={() => move(1)}
              aria-label="Next image"
              className="absolute right-3 top-1/2 grid h-9 w-9 -translate-y-1/2 place-items-center rounded-full bg-white/90 text-ink-700 opacity-0 shadow-sm backdrop-blur transition-opacity group-hover:opacity-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </>
        )}
      </div>

      {gallery.length > 1 && (
        <div className="flex gap-2 overflow-x-auto pb-1">
          {gallery.map((image, index) => (
            <button
              key={`${image}-${index}`}
              onClick={() => setActive(index)}
              aria-label={`View image ${index + 1}`}
              className={cn(
                "relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border-2 bg-white transition-all",
                active === index ? "border-brand-500" : "border-ink-100 hover:border-ink-300",
              )}
            >
              <Image src={image} alt="" fill sizes="64px" className="object-contain p-1.5" />
            </button>
          ))}
        </div>
      )}

      {zoomOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-ink-950/90 p-4" onClick={() => setZoomOpen(false)}>
          <button
            className="absolute right-5 top-5 grid h-10 w-10 place-items-center rounded-full bg-white/10 text-white"
            aria-label="Close zoom"
          >
            <X className="h-5 w-5" />
          </button>
          <div className="relative h-[80vh] w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
            <Image src={gallery[active]} alt={name} fill sizes="90vw" className="object-contain" />
          </div>
        </div>
      )}
    </div>
  );
}
