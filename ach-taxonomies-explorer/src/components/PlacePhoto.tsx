import { useState } from 'react';
import { ExternalLink } from 'lucide-react';
import type { CaseStudyMedia } from '../data/caseStudyMedia';

interface PlacePhotoProps {
  media: CaseStudyMedia;
  className?: string;
  showCredit?: boolean;
  overlayTitle?: string;
  overlaySubtitle?: string;
}

export function PlacePhoto({
  media,
  className = 'h-40 w-full',
  showCredit = true,
  overlayTitle,
  overlaySubtitle,
}: PlacePhotoProps) {
  const [failed, setFailed] = useState(false);

  return (
    <div
      className={`relative overflow-hidden bg-gradient-to-br ${media.fallbackGradient} ${className}`}
    >
      {!failed && (
        <img
          src={media.imageUrl}
          alt={media.alt}
          loading="lazy"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
      )}

      {/* Subtle readability gradient overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-950/20 to-transparent"
      />

      {(overlayTitle || overlaySubtitle) && (
        <div className="pointer-events-none absolute right-3 bottom-3 left-3 text-white">
          {overlayTitle && (
            <p className="font-serif text-sm font-semibold leading-snug drop-shadow-xs">
              {overlayTitle}
            </p>
          )}
          {overlaySubtitle && (
            <p className="mt-0.5 text-[11px] text-stone-200 drop-shadow-xs">
              {overlaySubtitle}
            </p>
          )}
        </div>
      )}

      {showCredit && (
        <a
          href={media.commonsUrl}
          target="_blank"
          rel="noreferrer"
          onClick={(e) => e.stopPropagation()}
          title={`Wikimedia Commons: ${media.caption} (${media.artist}, ${media.license})`}
          className="no-print absolute top-2 right-2 inline-flex items-center gap-1 rounded-md bg-slate-950/65 px-2 py-0.5 text-[10px] font-medium text-stone-100 backdrop-blur-xs transition hover:bg-slate-950/90"
        >
          <span>
            {media.artist} · {media.license}
          </span>
          <ExternalLink className="h-2.5 w-2.5" aria-hidden="true" />
        </a>
      )}
    </div>
  );
}
