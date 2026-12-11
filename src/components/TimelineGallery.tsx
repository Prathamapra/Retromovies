import { useEffect, useMemo, useRef, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowUpRight, Play, Plus, Trash2 } from 'lucide-react';
import { FilmDecade, RetroMovie, TIMELINE_ERAS } from '../data/retroMovies';
import { StorageMode } from './AddMovieModal';
import { FilmVisual } from './FilmVisual';

interface TimelineGalleryProps {
  movies: RetroMovie[];
  currentUser: User | null;
  storageMode: StorageMode;
  onSelectMovie: (movie: RetroMovie, list: RetroMovie[]) => void;
  onOpenAddMovie: () => void;
  onRemoveMovie: (movieId: string) => void;
}

type LanguageFilter = 'All' | 'Kannada' | 'Hindi';
type EraFilter = 'All' | FilmDecade;

export function TimelineGallery({
  movies,
  currentUser,
  storageMode,
  onSelectMovie,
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
    <section id="archive" className="py-10 lg:py-14 bg-white scroll-mt-16">
      <div ref={containerRef} className="max-w-[1200px] mx-auto px-6">
        {/* Compact Filter Bar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-neutral-200">
          <div className="flex items-baseline gap-3">
            <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717]">
              Film Gallery
            </h2>
            <span className="text-xs font-mono tabular-nums text-[#64748B]">
              {filteredMovies.length} {filteredMovies.length === 1 ? 'movie' : 'movies'}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {/* Language Filter */}
            <div
              role="group"
              aria-label="Filter by language"
              className="inline-flex items-center p-1 bg-neutral-100 rounded-lg border border-neutral-200"
            >
              {(['All', 'Kannada', 'Hindi'] as const).map((lang) => (
                <button
                  key={lang}
                  type="button"
                  onClick={() => setLanguageFilter(lang)}
                  className={`px-3 py-1 text-xs font-medium rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    languageFilter === lang
                      ? 'bg-[#171717] text-white shadow-xs'
                      : 'text-[#64748B] hover:text-[#171717]'
                  }`}
                >
                  {lang === 'All' ? 'All' : lang}
                </button>
              ))}
            </div>

            {/* Era Filter */}
            <div
              role="group"
              aria-label="Filter by era"
              className="inline-flex items-center p-1 bg-neutral-100 rounded-lg border border-neutral-200"
            >
              {(['All', '1970s', '1980s', '1990s', '2000s+'] as const).map((era) => (
                <button
                  key={era}
                  type="button"
                  onClick={() => setEraFilter(era)}
                  className={`px-2.5 py-1 text-xs font-mono tabular-nums rounded-md transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer ${
                    eraFilter === era
                      ? 'bg-white text-[#171717] shadow-xs border border-neutral-200'
                      : 'text-[#64748B] hover:text-[#171717]'
                  }`}
                >
                  {era === 'All' ? 'All Eras' : era}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onOpenAddMovie}
              className="inline-flex items-center gap-1 px-3 py-1.5 text-xs font-medium text-[#171717] border border-neutral-300 rounded-md hover:border-[#171717] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add Movie</span>
            </button>
          </div>
        </div>

        {/* Chronological Timeline Chapters */}
        <div id="timeline" className="mt-10 space-y-12 scroll-mt-20">
          {visibleEras.length === 0 ? (
            <div className="py-12 text-center border border-neutral-200 rounded-xl bg-neutral-50">
              <p className="text-sm text-[#64748B]">
                No movies match the current language and era filters.
              </p>
              <button
                type="button"
                onClick={() => {
                  setLanguageFilter('All');
                  setEraFilter('All');
                }}
                className="mt-3 px-4 py-2 text-xs font-medium bg-[#171717] text-white rounded-md cursor-pointer"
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
                    className="absolute left-0 top-2 bottom-2 w-px bg-neutral-200"
                  />

                  {/* Compact Chapter Header */}
                  <div className="relative flex flex-wrap items-baseline justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-3">
                      <span
                        aria-hidden="true"
                        className="absolute -left-[24px] sm:-left-[32px] top-1.5 w-2 h-2 rounded-full bg-[#171717] ring-4 ring-white"
                      />
                      <span className="text-xs font-mono tabular-nums text-[#64748B]">
                        {era.chapter}
                      </span>
                      <h3 className="font-serif text-xl sm:text-2xl font-semibold text-[#171717]">
                        {era.title}
                      </h3>
                    </div>
                    <span className="text-xs font-mono tabular-nums text-[#64748B]">
                      {era.yearsLabel} · {eraMovies.length}{' '}
                      {eraMovies.length === 1 ? 'film' : 'films'}
                    </span>
                  </div>

                  {/* Movie Thumbnail Cards */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
                    {eraMovies.map((movie, idx) => {
                      const isRevealed = visibleIds[movie.id] ?? false;
                      const canDelete =
                        Boolean(movie.isCommunityAdded) &&
                        (storageMode === 'd1' ||
                          (Boolean(currentUser) &&
                            (currentUser?.uid === movie.addedByUid ||
                              currentUser?.email === 'bhatpratham0@gmail.com')));

                      return (
                        <article
                          key={movie.id}
                          data-movie-id={movie.id}
                          data-reveal
                          style={{ transitionDelay: `${Math.min(idx * 60, 240)}ms` }}
                          className={`group flex flex-col border border-neutral-200 rounded-xl overflow-hidden bg-white hover:border-[#64748B] transition-all duration-400 ease-out ${
                            isRevealed ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-4'
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => onSelectMovie(movie, filteredMovies)}
                            className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
                          >
                            {/* 16:9 Thumbnail Frame */}
                            <div className="relative aspect-video w-full overflow-hidden border-b border-neutral-200 bg-[#171717]">
                              <FilmVisual movie={movie} />
                              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors duration-200 flex items-center justify-center opacity-0 group-hover:opacity-100">
                                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#171717]/90 px-3 py-1.5 rounded-md shadow-sm">
                                  <Play className="w-3.5 h-3.5" />
                                  <span>Preview &amp; Details</span>
                                </span>
                              </div>
                            </div>

                            {/* Title, Year, Language & Automatic Description */}
                            <div className="p-4 flex-1 flex flex-col justify-between gap-2">
                              <div>
                                <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#64748B]">
                                  <span>{movie.year}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-sans">{movie.language}</span>
                                  <span aria-hidden="true">·</span>
                                  <span className="font-sans truncate">{movie.director}</span>
                                </div>

                                <h4 className="font-serif text-lg font-semibold text-[#171717] mt-1 group-hover:text-[#64748B] transition-colors line-clamp-1">
                                  {movie.title}
                                </h4>

                                <p className="text-xs text-[#64748B] mt-1.5 line-clamp-2 leading-relaxed">
                                  {movie.synopsis ||
                                    `${movie.title} (${movie.year}) is a classic ${movie.language} feature film directed by ${movie.director}.`}
                                </p>
                              </div>
                            </div>
                          </button>

                          {/* Direct Movie Link Footer */}
                          <div className="px-4 py-2.5 border-t border-neutral-100 flex items-center justify-between gap-2 text-xs">
                            <a
                              href={movie.youtubeUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-medium text-[#171717] hover:text-[#64748B] underline underline-offset-4 whitespace-nowrap"
                            >
                              <span>Watch Movie</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </a>

                            <div className="flex items-center gap-2 min-w-0">
                              <span className="text-[#64748B] truncate">
                                {movie.isCommunityAdded
                                  ? `Added by ${movie.addedByName || 'Member'}`
                                  : movie.sourceLabel}
                              </span>
                              {canDelete && (
                                <button
                                  type="button"
                                  aria-label={`Remove ${movie.title}`}
                                  onClick={() => onRemoveMovie(movie.id)}
                                  className="p-1 text-[#64748B] hover:text-red-600 transition-colors cursor-pointer shrink-0"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              )}
                            </div>
                          </div>
                        </article>
                      );
                    })}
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
