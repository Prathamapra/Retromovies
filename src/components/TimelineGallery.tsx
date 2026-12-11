import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { Moon, Plus, Sun } from 'lucide-react';
import { FilmDecade, RetroMovie, TIMELINE_ERAS } from '../data/retroMovies';
import { StorageMode } from './AddMovieModal';
import { MovieCard } from './MovieCard';

interface TimelineGalleryProps {
  movies: RetroMovie[];
  currentUser: User | null;
  storageMode: StorageMode;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onSelectMovie: (movie: RetroMovie, list: RetroMovie[]) => void;
  onWatchLinkClick: (movieId: string) => void;
  onOpenAddMovie: () => void;
  onRemoveMovie: (movieId: string) => void;
}

type LanguageFilter = 'All' | 'Kannada' | 'Hindi';
type EraFilter = 'All' | FilmDecade;

export function TimelineGallery({
  movies,
  currentUser,
  storageMode,
  theme,
  onToggleTheme,
  onSelectMovie,
  onWatchLinkClick,
  onOpenAddMovie,
  onRemoveMovie,
}: TimelineGalleryProps) {
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('All');
  const [eraFilter, setEraFilter] = useState<EraFilter>('All');
  const [visibleIds, setVisibleIds] = useState<Record<string, boolean>>({});
  const containerRef = useRef<HTMLDivElement>(null);

  const filteredMovies = useMemo(() => {
    return movies.filter((movie) => {
      const matchesLang = languageFilter === 'All' || movie.language === languageFilter;
      const matchesEra = eraFilter === 'All' || movie.decade === eraFilter;
      return matchesLang && matchesEra;
    });
  }, [movies, languageFilter, eraFilter]);

  const visibleEras = useMemo(() => {
    return TIMELINE_ERAS.filter((era) => {
      if (eraFilter !== 'All' && era.decade !== eraFilter) return false;
      return filteredMovies.some((m) => m.decade === era.decade);
    });
  }, [eraFilter, filteredMovies]);

  useEffect(() => {
    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) {
      const all: Record<string, boolean> = {};
      filteredMovies.forEach((m) => {
        all[m.id] = true;
      });
      setVisibleIds(all);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            const id = entry.target.getAttribute('data-movie-id');
            if (id) {
              setVisibleIds((prev) => (prev[id] ? prev : { ...prev, [id]: true }));
            }
            observer.unobserve(entry.target);
          }
        });
      },
      { threshold: 0.08, rootMargin: '0px 0px -20px 0px' }
    );

    const nodes = containerRef.current?.querySelectorAll('[data-movie-id]');
    nodes?.forEach((node) => observer.observe(node));

    return () => observer.disconnect();
  }, [filteredMovies]);

  return (
    <section
      id="timeline"
      className="pt-22 pb-14 min-h-[75vh] bg-white dark:bg-[#050505] transition-colors duration-200"
    >
      <div ref={containerRef} className="max-w-[1200px] mx-auto px-6">
        {/* Page Header & Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1">
              Chronological Film Archive
            </p>
            <div className="flex items-baseline gap-3">
              <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100">
                Cinema Timeline
              </h1>
              <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                {filteredMovies.length} {filteredMovies.length === 1 ? 'movie' : 'movies'}
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Filter */}
            <div
              role="group"
              aria-label="Filter by language"
              className="inline-flex items-center p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800"
            >
              {(['All', 'Kannada', 'Hindi'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    languageFilter === lang
                      ? 'bg-[#171717] text-white dark:bg-white dark:text-[#171717] shadow-xs'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-neutral-100'
                  }`}
                >
                  {lang}
                </button>
              ))}
            </div>

            {/* Era Filter */}
            <div
              role="group"
              aria-label="Filter by era"
              className="inline-flex items-center p-1 bg-neutral-100 dark:bg-neutral-900 rounded-lg border border-neutral-200 dark:border-neutral-800"
            >
              {(['All', '1970s', '1980s', '1990s', '2000s+'] as const).map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => setEraFilter(era)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    eraFilter === era
                      ? 'bg-white dark:bg-neutral-800 text-[#171717] dark:text-neutral-100 shadow-xs border border-neutral-200 dark:border-neutral-700'
                      : 'text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-neutral-100'
                  }`}
                >
                  {era === 'All' ? 'All Eras' : era}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenAddMovie}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#171717] dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-md hover:border-[#171717] dark:hover:border-neutral-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Movie</span>
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
              className="inline-flex items-center justify-center w-8 h-8 text-[#171717] dark:text-neutral-100 border border-neutral-300 dark:border-neutral-700 rounded-md hover:border-[#171717] dark:hover:border-neutral-400 transition-colors shrink-0 cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {/* Chronological Timeline Chapters */}
        <div className="mt-10 space-y-12">
          {visibleEras.length === 0 ? (
            <div className="py-12 text-center border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50 dark:bg-neutral-900">
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                No movies match the current language and era filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLanguageFilter('All');
                  setEraFilter('All');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md cursor-pointer"
              >
                Reset Filters
              </button>
            </div>
          ) : (
            visibleEras.map((era) => {
              const eraMovies = filteredMovies.filter((m) => m.decade === era.decade);
              return (
                <div key={era.decade} className="relative pl-5 sm:pl-7 space-y-5">
                  <div
                    aria-hidden="true"
                    className="absolute left-0 top-2 bottom-2 w-px bg-neutral-200 dark:bg-neutral-800"
                  />

                  {/* Compact Chapter Header */}
                  <div className="relative flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[24px] sm:-left-[32px] top-1.5 w-2 h-2 rounded-full bg-[#171717] dark:bg-neutral-100 ring-4 ring-white dark:ring-[#050505]"
                      />
                      <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                        {era.chapter}
                      </span>
                      <h2 className="font-serif text-xl sm:text-2xl font-semibold text-[#171717] dark:text-neutral-100">
                        {era.title}
                      </h2>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                      {era.yearsLabel} · {eraMovies.length}{' '}
                      {eraMovies.length === 1 ? 'film' : 'films'}
                    </span>
                  </div>

                  {/* Movie Thumbnail Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {eraMovies.map((movie, idx) => (
                      <MovieCard
                        key={movie.id}
                        movie={movie}
                        currentUser={currentUser}
                        storageMode={storageMode}
                        revealed={visibleIds[movie.id] ?? true}
                        transitionDelayMs={Math.min(idx * 60, 240)}
                        onSelect={(selected) => onSelectMovie(selected, filteredMovies)}
                        onWatchLinkClick={onWatchLinkClick}
                        onRemove={onRemoveMovie}
                      />
                    ))}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </section>
  );
}
