import { useMemo, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowRight, Plus } from 'lucide-react';
import { FilmDecade, RetroMovie } from '../data/retroMovies';
import { StorageMode } from './AddMovieModal';
import { HeroSection } from './HeroSection';
import { MovieCard } from './MovieCard';

export type AppPage = 'home' | 'timeline' | 'search' | 'about';

interface HomePageProps {
  movies: RetroMovie[];
  currentUser: User | null;
  storageMode: StorageMode;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigatePage: (page: AppPage) => void;
  onSelectMovie: (movie: RetroMovie, list: RetroMovie[]) => void;
  onWatchLinkClick: (movieId: string) => void;
  onOpenAddMovie: () => void;
  onRemoveMovie: (movieId: string) => void;
}

type LanguageFilter = 'All' | 'Kannada' | 'Hindi';
type EraFilter = 'All' | FilmDecade;

export function HomePage({
  movies,
  currentUser,
  storageMode,
  theme,
  onToggleTheme,
  onNavigatePage,
  onSelectMovie,
  onWatchLinkClick,
  onOpenAddMovie,
  onRemoveMovie,
}: HomePageProps) {
  const [languageFilter, setLanguageFilter] = useState<LanguageFilter>('All');
  const [eraFilter, setEraFilter] = useState<EraFilter>('All');

  // Recently Added: community additions (newest first) followed by latest curated additions
  const recentlyAdded = useMemo(() => {
    const sorted = [...movies].sort((a, b) => {
      const aCommunity = a.isCommunityAdded ? 1 : 0;
      const bCommunity = b.isCommunityAdded ? 1 : 0;
      if (aCommunity !== bCommunity) return bCommunity - aCommunity;
      const aTime = a.createdAtMs ?? 0;
      const bTime = b.createdAtMs ?? 0;
      if (aTime !== bTime) return bTime - aTime;
      return b.year - a.year;
    });
    return sorted.slice(0, 3);
  }, [movies]);

  // Most Viewed: sorted by live view counts descending, then curated classics order
  const mostViewed = useMemo(() => {
    const sorted = [...movies].sort((a, b) => {
      const viewDiff = (b.views ?? 0) - (a.views ?? 0);
      if (viewDiff !== 0) return viewDiff;
      return 0;
    });
    return sorted.slice(0, 3);
  }, [movies]);

  // All Movies filtered by language and era
  const filteredAllMovies = useMemo(() => {
    return movies.filter((movie) => {
      const matchesLang = languageFilter === 'All' || movie.language === languageFilter;
      const matchesEra = eraFilter === 'All' || movie.decade === eraFilter;
      return matchesLang && matchesEra;
    });
  }, [movies, languageFilter, eraFilter]);

  return (
    <>
      <HeroSection
        movies={movies}
        theme={theme}
        onToggleTheme={onToggleTheme}
        onJumpToSearch={() => onNavigatePage('search')}
        onOpenAddMovie={onOpenAddMovie}
      />

      {/* Section 1: Recently Added */}
      <section className="py-10 bg-white dark:bg-[#050505] border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100">
                Recently Added
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
                Latest community additions and newly indexed free films.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('timeline')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] dark:text-neutral-100 hover:text-[#64748B] dark:hover:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Browse Timeline</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {recentlyAdded.map((movie) => (
              <MovieCard
                key={`recent-${movie.id}`}
                movie={movie}
                currentUser={currentUser}
                storageMode={storageMode}
                onSelect={(selected) => onSelectMovie(selected, recentlyAdded)}
                onWatchLinkClick={onWatchLinkClick}
                onRemove={onRemoveMovie}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Section 2: Most Viewed */}
      <section className="py-10 bg-neutral-50 dark:bg-[#0a0a0a] border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-wrap items-end justify-between gap-4 pb-5 border-b border-neutral-200 dark:border-neutral-800">
            <div>
              <h2 className="font-serif text-2xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100">
                Most Viewed
              </h2>
              <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-0.5">
                Top screenings updated live as you watch movies across the site.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigatePage('search')}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#171717] dark:text-neutral-100 hover:text-[#64748B] dark:hover:text-slate-300 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <span>Search OMDb &amp; YouTube</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>

          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
            {mostViewed.map((movie) => (
              <MovieCard
                key={`viewed-${movie.id}`}
                movie={movie}
                currentUser={currentUser}
                storageMode={storageMode}
                showViews
                onSelect={(selected) => onSelectMovie(selected, mostViewed)}
                onWatchLinkClick={onWatchLinkClick}
                onRemove={onRemoveMovie}
              />
            ))}
          </div>
        </div>
      </section>

      {/* Section 3: All Movies */}
      <section className="py-10 lg:py-12 bg-white dark:bg-[#050505] transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-6 border-b border-neutral-200 dark:border-neutral-800">
            <div className="flex items-baseline gap-3">
              <h2 className="font-serif text-2xl sm:text-3xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100">
                All Movies
              </h2>
              <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                {filteredAllMovies.length} {filteredAllMovies.length === 1 ? 'movie' : 'movies'}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              {/* Language Filter */}
              <div
                role="group"
                aria-label="Filter all movies by language"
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
                aria-label="Filter all movies by era"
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
            </div>
          </div>

          {filteredAllMovies.length === 0 ? (
            <div className="mt-8 py-12 text-center border border-neutral-200 dark:border-neutral-800 rounded-xl bg-neutral-50 dark:bg-neutral-900">
              <p className="text-sm text-[#64748B] dark:text-slate-400">
                No movies match the selected language and era filters.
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
            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {filteredAllMovies.map((movie) => (
                <MovieCard
                  key={`all-${movie.id}`}
                  movie={movie}
                  currentUser={currentUser}
                  storageMode={storageMode}
                  onSelect={(selected) => onSelectMovie(selected, filteredAllMovies)}
                  onWatchLinkClick={onWatchLinkClick}
                  onRemove={onRemoveMovie}
                />
              ))}
            </div>
          )}
        </div>
      </section>
    </>
  );
}
