import { useEffect, useState } from 'react';
import type { PostCategory } from '../types/content';
import { sanitizeImageUrl } from '../utils/url';

interface EditorialMediaProps {
  src?: string;
  alt: string;
  category: PostCategory;
  aspectClass?: string;
  className?: string;
  priority?: boolean;
  fit?: 'cover-top' | 'contain';
}

/**
 * Resilient editorial visual frame:
 * - Renders high-resolution editorial artwork when `src` is present.
 * - Supports `fit="contain"` for full uncropped display of any aspect ratio (1:1, 4:5, 16:9)
 *   and `fit="cover-top"` for listing cards so top headlines and portraits are never sliced off.
 * - Falls back cleanly to an archival architectural SVG plate so there are never broken image boxes.
 */
export function EditorialMedia({
  src,
  alt,
  category,
  aspectClass = 'aspect-[4/3]',
  className = '',
  priority = false,
  fit = 'cover-top',
}: EditorialMediaProps) {
  const safeSrc = sanitizeImageUrl(src);
  const [hasError, setHasError] = useState(false);
  const [isLoaded, setIsLoaded] = useState(false);

  useEffect(() => {
    setHasError(false);
    setIsLoaded(false);
  }, [safeSrc]);

  const showFallback = !safeSrc || hasError;
  const isContainMode = fit === 'contain' && !showFallback;

  return (
    <div
      className={`relative overflow-hidden border border-[#E5E7EB] dark:border-[#262D38] ${
        isContainMode
          ? 'bg-[#F4F3EE] dark:bg-[#131820] rounded-xl flex items-center justify-center'
          : `bg-[#F1EFE9] dark:bg-[#161C24] ${aspectClass}`
      } ${className}`}
    >
      {!showFallback ? (
        <>
          {!isLoaded && (
            <div
              aria-hidden="true"
              className={`${
                isContainMode ? 'min-h-[260px] w-full' : 'absolute inset-0'
              } animate-pulse bg-[#EAE6DC] dark:bg-[#1B222D]`}
            />
          )}
          <img
            src={safeSrc}
            alt={alt}
            referrerPolicy="no-referrer"
            loading={priority ? 'eager' : 'lazy'}
            decoding="async"
            onLoad={() => setIsLoaded(true)}
            onError={() => setHasError(true)}
            className={
              isContainMode
                ? `w-full max-h-[640px] object-contain mx-auto rounded-xl bg-[#F4F3EE] dark:bg-[#131820] transition-opacity duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] ${
                    isLoaded ? 'opacity-100' : 'opacity-0 absolute inset-0'
                  }`
                : `h-full w-full object-cover object-top transition-[opacity,transform] duration-500 ease-[cubic-bezier(0.16,1,0.3,1)] group-hover:scale-[1.025] ${
                    isLoaded ? 'opacity-100' : 'opacity-0'
                  }`
            }
          />
        </>
      ) : (
        <div
          role="img"
          aria-label={alt}
          className="flex h-full w-full items-center justify-center bg-[#F4F1EA] dark:bg-[#131820] p-6"
        >
          <svg
            viewBox="0 0 420 260"
            className="h-full w-full max-w-[380px] text-[#111827] dark:text-[#E5E7EB]"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            {/* Subtle architectural archival grid */}
            <defs>
              <pattern
                id="editorial-grid"
                width="28"
                height="28"
                patternUnits="userSpaceOnUse"
              >
                <path
                  d="M 28 0 L 0 0 0 28"
                  fill="none"
                  stroke="currentColor"
                  strokeOpacity="0.08"
                  strokeWidth="1"
                />
              </pattern>
            </defs>
            <rect width="420" height="260" fill="url(#editorial-grid)" />

            {/* Deterministic 4-stage pipeline diagram */}
            <line
              x1="44"
              y1="130"
              x2="376"
              y2="130"
              stroke="#0D9488"
              strokeWidth="1.5"
              strokeDasharray="4 4"
              strokeOpacity="0.7"
            />

            {/* Stage 1: Hash Manifest */}
            <rect
              x="28"
              y="98"
              width="74"
              height="64"
              rx="4"
              className="fill-[#FFFFFF] dark:fill-[#1A212C] stroke-[#D1D5DB] dark:stroke-[#334155]"
              strokeWidth="1.2"
            />
            <circle cx="65" cy="122" r="8" stroke="#0D9488" strokeWidth="1.5" />
            <path d="M53 144 H77" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />

            {/* Stage 2: Fold Isolation */}
            <rect
              x="126"
              y="88"
              width="78"
              height="84"
              rx="4"
              className="fill-[#FFFFFF] dark:fill-[#1A212C] stroke-[#0D9488]"
              strokeWidth="1.4"
            />
            <rect
              x="138"
              y="102"
              width="54"
              height="14"
              rx="2"
              fill="#0D9488"
              fillOpacity="0.18"
            />
            <rect
              x="138"
              y="123"
              width="54"
              height="14"
              rx="2"
              fill="#D97706"
              fillOpacity="0.22"
            />
            <rect
              x="138"
              y="144"
              width="38"
              height="14"
              rx="2"
              fill="#0D9488"
              fillOpacity="0.14"
            />

            {/* Stage 3: Seed Lock */}
            <rect
              x="228"
              y="98"
              width="74"
              height="64"
              rx="4"
              className="fill-[#FFFFFF] dark:fill-[#1A212C] stroke-[#D1D5DB] dark:stroke-[#334155]"
              strokeWidth="1.2"
            />
            <path
              d="M254 126 L263 135 L278 117"
              stroke="#D97706"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path d="M248 146 H282" stroke="currentColor" strokeOpacity="0.35" strokeWidth="1.5" />

            {/* Stage 4: Ledger */}
            <rect
              x="324"
              y="98"
              width="68"
              height="64"
              rx="4"
              className="fill-[#FFFFFF] dark:fill-[#1A212C] stroke-[#D1D5DB] dark:stroke-[#334155]"
              strokeWidth="1.2"
            />
            <path d="M338 118 H378" stroke="#0D9488" strokeWidth="1.5" />
            <path d="M338 130 H370" stroke="currentColor" strokeOpacity="0.45" strokeWidth="1.5" />
            <path d="M338 142 H374" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1.5" />

            {/* Corner registration ticks */}
            <path d="M12 24 V12 H24" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
            <path d="M396 12 H408 V24" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
            <path d="M12 236 V248 H24" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />
            <path d="M396 248 H408 V236" stroke="currentColor" strokeOpacity="0.3" strokeWidth="1" />

            <text
              x="210"
              y="224"
              textAnchor="middle"
              className="fill-[#6B7280] dark:fill-[#9CA3AF] font-mono text-[10px]"
            >
              {category === 'Articles'
                ? 'MUKITU INSIDE — EDITORIAL ARTICLE PLATE'
                : 'ARCHIVAL RESEARCH PLATE'}
            </text>
          </svg>
        </div>
      )}
    </div>
  );
}
