"use client";

import { useState } from "react";
import { Image as ImageIcon } from "lucide-react";

export function ProductGallery({
  images,
  title,
}: {
  images: string[];
  title: string;
}) {
  const [active, setActive] = useState(0);
  const selected = images[active];

  return (
    <div>
      <div className="aspect-[4/5] overflow-hidden rounded-3xl bg-slate-100">
        {selected ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={selected}
            alt={title}
            width={900}
            height={1125}
            fetchPriority="high"
            decoding="async"
            className="size-full object-cover"
          />
        ) : (
          <div className="grid size-full place-items-center text-slate-300">
            <ImageIcon size={44} strokeWidth={1.2} />
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3 overflow-x-auto">
          {images.map((image, index) => (
            <button
              key={`${image}-${index}`}
              type="button"
              onClick={() => setActive(index)}
              aria-label={`Show product image ${index + 1}`}
              aria-pressed={active === index}
              className={`size-[4.5rem] shrink-0 overflow-hidden rounded-xl border-2 bg-slate-100 ${
                active === index ? "border-[var(--store-primary)]" : "border-transparent"
              }`}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={image}
                alt=""
                width={72}
                height={72}
                loading="lazy"
                decoding="async"
                className="size-full object-cover"
              />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
