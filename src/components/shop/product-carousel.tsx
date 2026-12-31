"use client";

import { useRef } from "react";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { ProductCard } from "./product-card";
import type { Product } from "@/lib/types";

export function ProductCarousel({ products }: { products: Product[] }) {
  const scroller = useRef<HTMLDivElement>(null);

  function scroll(direction: 1 | -1) {
    const node = scroller.current;
    if (!node) return;
    const amount = node.clientWidth * 0.8;
    node.scrollBy({ left: direction * amount, behavior: "smooth" });
  }

  return (
    <div className="relative">
      <div
        ref={scroller}
        className="no-scrollbar -mx-1 flex snap-x snap-mandatory gap-3 overflow-x-auto px-1 pb-1"
      >
        {products.map((product) => (
          <div key={product.id} className="w-[46%] shrink-0 snap-start sm:w-[31%] lg:w-[23.2%]">
            <ProductCard product={product} />
          </div>
        ))}
      </div>

      <button
        onClick={() => scroll(-1)}
        aria-label="Scroll left"
        className="absolute -left-3 top-[38%] hidden h-9 w-9 place-items-center rounded-full border border-ink-100 bg-white text-ink-600 shadow-card transition-all hover:scale-105 hover:text-brand-600 lg:grid"
      >
        <ChevronLeft className="h-4 w-4" />
      </button>
      <button
        onClick={() => scroll(1)}
        aria-label="Scroll right"
        className="absolute -right-3 top-[38%] hidden h-9 w-9 place-items-center rounded-full border border-ink-100 bg-white text-ink-600 shadow-card transition-all hover:scale-105 hover:text-brand-600 lg:grid"
      >
        <ChevronRight className="h-4 w-4" />
      </button>
    </div>
  );
}
