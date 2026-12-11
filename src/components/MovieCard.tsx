import { User } from 'firebase/auth';
import { ArrowUpRight, Play, Trash2 } from 'lucide-react';
import { RetroMovie } from '../data/retroMovies';
import { StorageMode } from './AddMovieModal';
import { FilmVisual } from './FilmVisual';

interface MovieCardProps {
  movie: RetroMovie;
  currentUser: User | null;
  storageMode: StorageMode;
  showViews?: boolean;
  revealed?: boolean;
  transitionDelayMs?: number;
  onSelect: (movie: RetroMovie) => void;
  onWatchLinkClick?: (movieId: string) => void;
  onRemove?: (movieId: string) => void;
}

export function MovieCard({
  movie,
  currentUser,
  storageMode,
  showViews = false,
  revealed = true,
  transitionDelayMs = 0,
  onSelect,
  onWatchLinkClick,
  onRemove,
}: MovieCardProps) {
  const canDelete =
    Boolean(onRemove) &&
    Boolean(movie.isCommunityAdded) &&
    (storageMode === 'd1' ||
      (Boolean(currentUser) &&
        (currentUser?.uid === movie.addedByUid ||
          currentUser?.email === 'bhatpratham0@gmail.com')));

  const viewCount = movie.views ?? 0;

  return (
    <article
      data-movie-id={movie.id}
      data-reveal
      style={transitionDelayMs > 0 ? { transitionDelay: `${transitionDelayMs}ms` } : undefined}
      className={`group flex flex-col border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-[#111111] hover:border-[#64748B] dark:hover:border-neutral-500 transition-all duration-400 ease-out ${
        revealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
      }`}
    >
      <button
        type="button"
        onClick={() => onSelect(movie)}
        className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-white"
      >
        <div className="relative aspect-video w-full overflow-hidden border-b border-neutral-200 dark:border-neutral-800 bg-[#171717]">
          <FilmVisual movie={movie} />
          <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#171717]/90 px-3 py-1.5 rounded-md shadow-sm">
              <Play className="w-3.5 h-3.5" />
              <span>Preview &amp; Details</span>
            </span>
          </div>
        </div>

        <div className="p-4 flex-1 flex flex-col justify-between gap-2">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              <span>{movie.year}</span>
              <span aria-hidden="true">·</span>
              <span className="font-sans">{movie.language}</span>
              <span aria-hidden="true">·</span>
              {showViews ? (
                <span className="truncate">
                  {viewCount} {viewCount === 1 ? 'view' : 'views'}
                </span>
              ) : (
                <span className="font-sans truncate">{movie.director}</span>
              )}
            </div>

            <h4 className="font-serif text-lg font-semibold text-[#171717] dark:text-neutral-100 mt-1 group-hover:text-[#64748B] dark:group-hover:text-slate-300 transition-colors line-clamp-1">
              {movie.title}
            </h4>

            <p className="text-xs text-[#64748B] dark:text-slate-400 mt-1.5 line-clamp-2 leading-relaxed dark:tracking-[0.005em]">
              {movie.synopsis ||
                `${movie.title} (${movie.year}) is a classic ${movie.language} feature film directed by ${movie.director}.`}
            </p>
          </div>
        </div>
      </button>

      <div className="px-4 py-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2 text-xs">
        <a
          href={movie.youtubeUrl}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => onWatchLinkClick?.(movie.id)}
          className="inline-flex items-center gap-1 font-medium text-[#171717] dark:text-neutral-100 hover:text-[#64748B] dark:hover:text-slate-300 underline underline-offset-4 whitespace-nowrap"
        >
          <span>Watch Movie</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </a>

        <div className="flex items-center gap-2 min-w-0">
          <span className="text-[#64748B] dark:text-slate-400 truncate">
            {movie.isCommunityAdded
              ? `Added by ${movie.addedByName || 'Member'}`
              : movie.sourceLabel}
          </span>
          {canDelete && onRemove && (
            <button
              type="button"
              aria-label={`Remove ${movie.title}`}
              onClick={() => onRemove(movie.id)}
              className="p-1 text-[#64748B] dark:text-slate-400 hover:text-red-600 dark:hover:text-red-400 transition-colors cursor-pointer shrink-0"
            >
              <Trash2 className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>
    </article>
  );
}
