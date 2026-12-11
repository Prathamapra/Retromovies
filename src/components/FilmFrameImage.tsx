import { useState } from "react";
import { Film } from "lucide-react";

interface FilmFrameImageProps {
  src: string | null;
  alt: string;
  title: string;
  year: number;
  language: string;
  reelCode: string;
  className?: string;
}

export function FilmFrameImage({
  src,
  alt,
  title,
  year,
  language,
  reelCode,
  className = "",
}: FilmFrameImageProps) {
  const [hasError, setHasError] = useState(false);

  if (src && !hasError) {
    return (
      <div className={`relative overflow-hidden bg-neutral-900 ${className}`}>
        <img
          src={src}
          alt={alt}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setHasError(true)}
          className="h-full w-full object-cover grayscale contrast-110 transition-transform duration-500 ease-out group-hover:scale-[1.03]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-gradient-to-t from-neutral-950/35 via-transparent to-transparent"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative flex flex-col justify-between overflow-hidden bg-neutral-900 p-5 text-white ${className}`}
      role="img"
      aria-label={alt}
    >
      {/* 35mm sprocket perforation strips */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 left-2 flex flex-col justify-around opacity-25"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <span key={idx} className="h-2.5 w-1.5 rounded-[1px] bg-white" />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-y-0 right-2 flex flex-col justify-around opacity-25"
      >
        {Array.from({ length: 6 }).map((_, idx) => (
          <span key={idx} className="h-2.5 w-1.5 rounded-[1px] bg-white" />
        ))}
      </div>

      {/* Subtle radial silver-halide vignette */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_30%_25%,rgba(148,163,184,0.22),transparent_65%)]"
      />

      <div className="relative z-10 flex items-center justify-between px-4 font-mono text-[11px] tracking-wider text-slate-300">
        <span>{reelCode}</span>
        <Film className="h-3.5 w-3.5 text-slate-400" />
      </div>

      <div className="relative z-10 my-auto px-4 text-center">
        <p className="font-serif text-xl leading-snug font-semibold tracking-tight text-white">
          {title}
        </p>
        <p className="mt-1.5 font-mono text-xs text-slate-300 tabular-nums">
          {year} · {language}
        </p>
      </div>

      <div className="relative z-10 flex items-center justify-between border-t border-white/15 px-4 pt-2 font-mono text-[10px] text-slate-400">
        <span>35MM ARCHIVE</span>
        <span>FREE ON YOUTUBE</span>
      </div>
    </div>
  );
}
