import { useEffect, useState } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, Image as ImageIcon, Play, X } from 'lucide-react';
import { RetroMovie } from '../data/retroMovies';
import { FilmVisual } from './FilmVisual';

interface LightboxModalProps {
  movie: RetroMovie | null;
  playlist: RetroMovie[];
  onClose: () => void;
  onNavigate: (nextMovie: RetroMovie) => void;
  onWatchLinkClick?: (movieId: string) => void;
}

export function LightboxModal({
  movie,
  playlist,
  onClose,
  onNavigate,
  onWatchLinkClick,
}: LightboxModalProps) {
  const [viewMode, setViewMode] = useState<'player' | 'still'>('player');

  const currentIndex = movie ? playlist.findIndex((m) => m.id === movie.id) : -1;
  const hasPrev = currentIndex > 0;
  const hasNext = currentIndex >= 0 && currentIndex < playlist.length - 1;

  useEffect(() => {
    setViewMode(movie?.youtubeId ? 'player' : 'still');
  }, [movie?.id, movie?.youtubeId]);

  useEffect(() => {
    if (!movie) return;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowLeft' && hasPrev) {
        onNavigate(playlist[currentIndex - 1]);
      } else if (e.key === 'ArrowRight' && hasNext) {
        onNavigate(playlist[currentIndex + 1]);
      }
    };

    window.addEventListener('keydown', handleKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKey);
    };
  }, [movie, currentIndex, hasPrev, hasNext, onClose, onNavigate, playlist]);

  if (!movie) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={`${movie.title} (${movie.year}) screening lightbox`}
      className="fixed inset-0 z-50 bg-black/85 backdrop-blur-xs flex items-center justify-center p-4 sm:p-6"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="relative w-full max-w-4xl bg-white dark:bg-[#111111] text-[#171717] dark:text-neutral-100 rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 shadow-2xl max-h-[92vh] flex flex-col"
      >
        {/* Top Bar */}
        <div className="px-5 py-3 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between gap-4 bg-white dark:bg-[#111111]">
          <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400 truncate">
            <span>{movie.year}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans">{movie.language}</span>
            <span aria-hidden="true">·</span>
            <span className="font-sans truncate">{movie.director}</span>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <div className="inline-flex p-0.5 bg-neutral-100 dark:bg-neutral-900 rounded-md border border-neutral-200 dark:border-neutral-800">
              <button
                type="button"
                onClick={() => setViewMode('player')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                  viewMode === 'player'
                    ? 'bg-[#171717] text-white dark:bg-white dark:text-[#171717]'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-neutral-100'
                }`}
              >
                <Play className="w-3.5 h-3.5" />
                <span>Watch</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('still')}
                className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-xs transition-colors cursor-pointer ${
                  viewMode === 'still'
                    ? 'bg-white dark:bg-neutral-800 text-[#171717] dark:text-neutral-100 shadow-xs'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-neutral-100'
                }`}
              >
                <ImageIcon className="w-3.5 h-3.5" />
                <span>Thumbnail</span>
              </button>
            </div>

            <button
              type="button"
              aria-label="Close lightbox"
              onClick={onClose}
              className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-neutral-200 dark:border-neutral-800 text-[#171717] dark:text-neutral-100 hover:bg-neutral-100 dark:hover:bg-neutral-800 transition-colors cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Media Stage */}
        <div className="relative aspect-video w-full bg-[#171717] overflow-hidden shrink-0">
          {viewMode === 'player' && movie.youtubeId ? (
            <iframe
              title={`${movie.title} (${movie.year}) YouTube Player`}
              src={`https://www.youtube-nocookie.com/embed/${movie.youtubeId}?autoplay=1&rel=0`}
              className="w-full h-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          ) : (
            <FilmVisual movie={movie} />
          )}
        </div>

        {/* Details & Lightbox Navigation */}
        <div className="p-5 overflow-y-auto flex flex-col gap-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="font-serif text-2xl font-semibold text-[#171717] dark:text-neutral-100">
                {movie.title}
              </h2>
              <p className="text-xs text-[#64748B] dark:text-slate-400 mt-0.5 leading-relaxed">
                {movie.synopsis}
              </p>
            </div>

            <a
              href={movie.youtubeUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => onWatchLinkClick?.(movie.id)}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 self-start"
            >
              <span>Open Direct Movie</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </a>
          </div>

          <div className="flex items-center justify-between pt-3 border-t border-neutral-200 dark:border-neutral-800">
            <button
              type="button"
              disabled={!hasPrev}
              onClick={() => hasPrev && onNavigate(playlist[currentIndex - 1])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171717] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
              <span>Previous</span>
            </button>

            <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              {currentIndex + 1} / {playlist.length}
            </span>

            <button
              type="button"
              disabled={!hasNext}
              onClick={() => hasNext && onNavigate(playlist[currentIndex + 1])}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#171717] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
            >
              <span>Next</span>
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
