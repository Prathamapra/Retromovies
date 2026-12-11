import { useEffect, useState } from 'react';
import { Film } from 'lucide-react';
import { RetroMovie, ytThumb } from '../data/retroMovies';

interface FilmVisualProps {
  movie: Pick<
    RetroMovie,
    'title' | 'year' | 'language' | 'director' | 'frameCode' | 'imagePath' | 'thumbnailUrl' | 'youtubeId'
  >;
  className?: string;
}

export function FilmVisual({ movie, className = '' }: FilmVisualProps) {
  const primaryThumb =
    movie.thumbnailUrl || (movie.youtubeId ? ytThumb(movie.youtubeId) : undefined);

  const [sourceIndex, setSourceIndex] = useState(0);

  const candidates = [primaryThumb, movie.imagePath].filter(
    (src): src is string => Boolean(src && src.trim().length > 0)
  );

  useEffect(() => {
    setSourceIndex(0);
  }, [primaryThumb, movie.imagePath]);

  const activeSrc = candidates[sourceIndex];

  if (activeSrc) {
    return (
      <div className={`relative w-full h-full overflow-hidden bg-[#171717] ${className}`}>
        <img
          src={activeSrc}
          alt={`${movie.title} (${movie.year ?? 'Classic'}) thumbnail`}
          referrerPolicy="no-referrer"
          loading="lazy"
          onError={() => setSourceIndex((prev) => prev + 1)}
          className="w-full h-full object-cover scale-[1.03] grayscale-[20%] group-hover:grayscale-0 group-hover:scale-[1.07] transition-all duration-300 ease-out"
        />
      </div>
    );
  }

  return (
    <div
      className={`relative w-full h-full overflow-hidden bg-gradient-to-br from-[#171717] via-neutral-800 to-slate-800 text-white flex flex-col justify-between p-4 select-none ${className}`}
    >
      <div
        aria-hidden="true"
        className="flex items-center justify-between border-b border-white/15 pb-2 text-[11px] font-mono tabular-nums text-slate-300"
      >
        <span>{movie.frameCode || 'ARCHIVE'}</span>
        <span>35MM</span>
      </div>

      <div className="my-auto py-2">
        <div className="flex items-center gap-1.5 text-slate-400 text-xs mb-1">
          <Film className="w-3.5 h-3.5" />
          <span>{movie.language}</span>
        </div>
        <p className="font-serif text-lg sm:text-xl font-semibold leading-snug text-white line-clamp-2">
          {movie.title}
        </p>
      </div>

      <div className="flex items-center justify-between border-t border-white/15 pt-2 text-xs font-mono tabular-nums text-slate-300">
        <span>{movie.year ?? 'CLASSIC'}</span>
        <span>YOUTUBE</span>
      </div>
    </div>
  );
}
