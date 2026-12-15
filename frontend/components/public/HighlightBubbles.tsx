/* eslint-disable @next/next/no-img-element -- Cloudinary URLs, plain <img> by design */
import { squareUrl } from "@/lib/cloudinary";
import type { Category } from "@/lib/types";

interface Props {
  categories: Category[] | null;
  active: string; // slug, "" = all
  dimmed: boolean; // a hashtag filter is on → no bubble is "active"
  onSelect: (slug: string) => void;
}

export function Bubble({
  label,
  icon,
  from,
  to,
  cover,
  active,
  onClick,
  delay,
}: {
  label: string;
  icon: string;
  from: string;
  to: string;
  cover?: string;
  active: boolean;
  onClick: () => void;
  /** Entrance stagger in ms (public page only). */
  delay?: number;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={`flex w-[76px] shrink-0 flex-col items-center gap-2 sm:w-[88px] ${delay !== undefined ? "pop" : ""}`}
      style={delay !== undefined ? { animationDelay: `${delay}ms` } : undefined}
    >
      <span className={`bubble size-[66px] sm:size-[76px] ${active ? "bubble-active" : ""}`}>
        <span
          className="bubble-inner text-2xl sm:text-[1.7rem]"
          style={{ "--b1": from, "--b2": to } as React.CSSProperties}
        >
          {cover ? (
            <img src={squareUrl(cover, 180)} alt="" className="absolute inset-0 size-full object-cover" />
          ) : (
            <span aria-hidden="true" className="bubble-icon drop-shadow-[0_1px_2px_#000a]">
              {/* U+FE0E: draw ❄ ♡ ☆ … as text glyphs, not colour emoji (iOS) */}
              {`${icon}\uFE0E`}
            </span>
          )}
        </span>
      </span>
      <span className={`max-w-full truncate text-sm font-semibold transition-colors ${active ? "text-ink" : "text-ash"}`}>
        {label}
      </span>
    </button>
  );
}

export function HighlightBubbles({ categories, active, dimmed, onSelect }: Props) {
  return (
    <nav
      aria-label="Categories"
      className="no-scrollbar -mx-3 mt-6 flex gap-2 overflow-x-auto px-3 pb-3 pt-2 sm:gap-4"
    >
      <Bubble label="all" icon="†" from="#c0353b" to="#3a0e11" active={!dimmed && active === ""} onClick={() => onSelect("")} delay={150} />
      {categories === null
        ? Array.from({ length: 4 }, (_, i) => (
            <div key={i} className="flex w-[76px] shrink-0 flex-col items-center gap-2 sm:w-[88px]">
              <div className="skeleton size-[66px] rounded-full sm:size-[76px]" />
              <div className="skeleton h-3 w-12 rounded" />
            </div>
          ))
        : categories.map((c, i) => (
            <Bubble
              key={c.id}
              label={c.name}
              icon={c.icon || "✧"}
              from={c.gradientFrom}
              to={c.gradientTo}
              cover={c.coverImageUrl}
              active={!dimmed && active === c.slug}
              onClick={() => onSelect(c.slug)}
              delay={210 + i * 60}
            />
          ))}
    </nav>
  );
}
