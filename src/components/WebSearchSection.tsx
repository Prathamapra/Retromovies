import { FormEvent, useState } from 'react';
import { User } from 'firebase/auth';
import { ArrowUpRight, Check, Loader2, Play, Plus, Search } from 'lucide-react';
import { signInWithGoogle } from '../firebase';
import { RetroMovie, getDecadeForYear } from '../data/retroMovies';
import { StorageMode, saveMovieToSiteCatalog } from './AddMovieModal';
import { FilmVisual } from './FilmVisual';

interface WebSource {
  uri: string;
  title: string;
}

interface SearchApiMovie {
  title: string;
  year: number | null;
  language: string;
  director: string;
  synopsis: string;
  youtubeUrl: string;
  youtubeId: string | null;
  thumbnailUrl: string | null;
  forumNote: string;
}

interface WebSearchSectionProps {
  inputRef: React.RefObject<HTMLInputElement | null>;
  currentUser: User | null;
  storageMode: StorageMode;
  onSelectMovie: (movie: RetroMovie, list: RetroMovie[]) => void;
  onMovieAdded?: () => void;
}

const QUICK_QUERIES = [
  { label: 'Vaastav (Hindi)', query: 'Vaastav 1999', lang: 'Hindi' },
  { label: 'Upendra (Kannada)', query: 'Upendra 1999', lang: 'Kannada' },
  { label: 'Swastik (Kannada)', query: 'Swastik 1998', lang: 'Kannada' },
  { label: 'Om (Kannada)', query: 'Om 1995', lang: 'Kannada' },
];

export function WebSearchSection({
  inputRef,
  currentUser,
  storageMode,
  onSelectMovie,
  onMovieAdded,
}: WebSearchSectionProps) {
  const [query, setQuery] = useState('');
  const [language, setLanguage] = useState<'All' | 'Kannada' | 'Hindi'>('All');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [results, setResults] = useState<RetroMovie[]>([]);
  const [sources, setSources] = useState<WebSource[]>([]);
  const [lastSearchedQuery, setLastSearchedQuery] = useState<string | null>(null);
  const [addingIds, setAddingIds] = useState<Record<string, 'saving' | 'saved'>>({});

  const runSearch = async (searchQuery: string, searchLang: 'All' | 'Kannada' | 'Hindi') => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      setError('Enter at least 2 characters to search.');
      return;
    }

    setLoading(true);
    setError(null);
    setLastSearchedQuery(trimmed);

    try {
      const res = await fetch('/api/search-movies', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query: trimmed, language: searchLang }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Search failed. Please try again.');
      }

      const mapped: RetroMovie[] = (Array.isArray(data.movies) ? data.movies : []).map(
        (m: SearchApiMovie, idx: number): RetroMovie => {
          const yr = m.year ?? 1995;
          return {
            id: `web-${idx}-${m.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
            title: m.title,
            year: yr,
            decade: getDecadeForYear(yr),
            language: m.language || (searchLang === 'All' ? 'Indian Cinema' : searchLang),
            director: m.director || 'Classic Archive',
            runtime: 'Full Feature',
            frameCode: `WEB-${String(idx + 1).padStart(2, '0')}`,
            synopsis: m.synopsis,
            curatorNote: m.forumNote,
            youtubeUrl: m.youtubeUrl,
            youtubeId: m.youtubeId,
            thumbnailUrl: m.thumbnailUrl,
            sourceLabel: 'OMDb Index',
          };
        }
      );

      setResults(mapped);
      setSources(Array.isArray(data.sources) ? data.sources : []);
      if (mapped.length === 0) {
        setError('No matching classic films were found for that query.');
      }
    } catch (err: unknown) {
      setResults([]);
      setSources([]);
      setError(err instanceof Error ? err.message : 'Unable to reach search service.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddResultToSite = async (movie: RetroMovie) => {
    if (!movie.youtubeId) {
      setError(`Could not verify a direct YouTube video ID for "${movie.title}".`);
      return;
    }

    let activeUser = currentUser;
    if (storageMode === 'firebase' && !activeUser) {
      try {
        activeUser = await signInWithGoogle();
        if (!activeUser) return;
      } catch (err: unknown) {
        setError(err instanceof Error ? err.message : 'Google sign-in failed.');
        return;
      }
    }

    setAddingIds((prev) => ({ ...prev, [movie.id]: 'saving' }));
    try {
      await saveMovieToSiteCatalog({
        title: movie.title,
        year: movie.year,
        language: movie.language,
        director: movie.director,
        youtubeId: movie.youtubeId,
        synopsis: movie.synopsis,
        sourceLabel: 'OMDb Discovery',
        storageMode,
        user: activeUser,
      });
      setAddingIds((prev) => ({ ...prev, [movie.id]: 'saved' }));
      onMovieAdded?.();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not add movie to site.');
      setAddingIds((prev) => {
        const next = { ...prev };
        delete next[movie.id];
        return next;
      });
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    runSearch(query, language);
  };

  return (
    <section
      id="web-search"
      className="pt-22 pb-14 min-h-[75vh] bg-neutral-50 dark:bg-[#0a0a0a] border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200"
    >
      <div className="max-w-[1200px] mx-auto px-6">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 mb-1">
              Movie Discovery
            </p>
            <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100">
              Search OMDb &amp; YouTube
            </h1>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 mt-1">
              Discover classic Indian movies via OMDb metadata with direct YouTube watch links and thumbnails.
            </p>
          </div>
        </div>

        {/* Search Form */}
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-[#111111] border border-neutral-200 dark:border-neutral-800 rounded-xl p-3.5 sm:p-4"
        >
          <div className="flex flex-col md:flex-row gap-2.5">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#64748B] dark:text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                ref={inputRef}
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search by title or year e.g. Vaastav 1999, Upendra, Sholay..."
                aria-label="Search classic Indian movies via OMDb and YouTube"
                className="w-full min-h-[42px] pl-10 pr-4 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300 focus:bg-white dark:focus:bg-neutral-950 transition-colors"
              />
            </div>

            <select
              value={language}
              onChange={(e) => setLanguage(e.target.value as 'All' | 'Kannada' | 'Hindi')}
              aria-label="Filter web search by language"
              className="min-h-[42px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300 cursor-pointer"
            >
              <option value="All">All Languages</option>
              <option value="Kannada">Kannada</option>
              <option value="Hindi">Hindi</option>
            </select>

            <button
              type="submit"
              disabled={loading}
              className="min-h-[42px] px-5 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-60 transition-colors inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
            >
              {loading ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Searching...</span>
                </>
              ) : (
                <span>Search Movies</span>
              )}
            </button>
          </div>

          <div className="mt-3 pt-2.5 border-t border-neutral-100 dark:border-neutral-800 flex flex-wrap items-center gap-2">
            <span className="text-xs text-[#64748B] dark:text-slate-400 mr-1">Quick searches:</span>
            {QUICK_QUERIES.map((preset) => (
              <button
                key={preset.label}
                type="button"
                onClick={() => {
                  setQuery(preset.query);
                  setLanguage(preset.lang as 'Kannada' | 'Hindi');
                  runSearch(preset.query, preset.lang as 'Kannada' | 'Hindi');
                }}
                className="px-2.5 py-1 text-xs font-medium text-[#171717] dark:text-neutral-200 bg-neutral-100 dark:bg-neutral-800 hover:bg-neutral-200 dark:hover:bg-neutral-700 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {preset.label}
              </button>
            ))}
          </div>
        </form>

        {/* Loading State */}
        {loading && (
          <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5" aria-live="polite">
            {[0, 1, 2].map((skeleton) => (
              <div
                key={skeleton}
                className="border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#111111] overflow-hidden animate-pulse"
              >
                <div className="aspect-video bg-neutral-200 dark:bg-neutral-800" />
                <div className="p-4 space-y-2.5">
                  <div className="h-3 w-20 bg-neutral-200 dark:bg-neutral-800 rounded" />
                  <div className="h-4 w-3/4 bg-neutral-200 dark:bg-neutral-800 rounded" />
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div
            role="alert"
            className="mt-6 p-4 border border-neutral-300 dark:border-neutral-700 bg-white dark:bg-[#111111] rounded-xl text-xs text-[#171717] dark:text-neutral-200"
          >
            {error}
          </div>
        )}

        {/* Discovered Results */}
        {!loading && results.length > 0 && (
          <div className="mt-8 space-y-6">
            <div className="flex items-baseline justify-between border-b border-neutral-200 dark:border-neutral-800 pb-2.5">
              <p className="text-xs font-medium text-[#171717] dark:text-neutral-100">
                Direct movie matches for “{lastSearchedQuery}”
              </p>
              <span className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                {results.length} found
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5">
              {results.map((movie) => {
                const addState = addingIds[movie.id];
                return (
                  <article
                    key={movie.id}
                    className="group flex flex-col border border-neutral-200 dark:border-neutral-800 rounded-xl overflow-hidden bg-white dark:bg-[#111111] hover:border-[#171717] dark:hover:border-neutral-500 transition-colors"
                  >
                    <button
                      type="button"
                      onClick={() => onSelectMovie(movie, results)}
                      className="text-left flex flex-col flex-1 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-white"
                    >
                      <div className="relative aspect-video w-full border-b border-neutral-200 dark:border-neutral-800 overflow-hidden bg-[#171717]">
                        <FilmVisual movie={movie} />
                        <div className="absolute inset-0 bg-black/0 group-hover:bg-black/25 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100">
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-white bg-[#171717]/90 px-3 py-1.5 rounded-md">
                            <Play className="w-3.5 h-3.5" />
                            <span>Screen Movie</span>
                          </span>
                        </div>
                      </div>

                      <div className="p-4 flex-1 flex flex-col gap-1.5">
                        <div className="flex items-center gap-2 text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
                          <span>{movie.year}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-sans">{movie.language}</span>
                        </div>
                        <h3 className="font-serif text-lg font-semibold text-[#171717] dark:text-neutral-100 line-clamp-1">
                          {movie.title}
                        </h3>
                        <p className="text-xs text-[#64748B] dark:text-slate-400 line-clamp-2 dark:tracking-[0.005em]">
                          {movie.synopsis}
                        </p>
                      </div>
                    </button>

                    <div className="px-4 py-2.5 border-t border-neutral-100 dark:border-neutral-800/80 flex items-center justify-between gap-2">
                      <a
                        href={movie.youtubeUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#171717] dark:text-neutral-100 hover:text-[#64748B] dark:hover:text-slate-300 underline underline-offset-4 whitespace-nowrap"
                      >
                        <span>Watch Movie</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>

                      {movie.youtubeId && (
                        <button
                          type="button"
                          disabled={addState === 'saving' || addState === 'saved'}
                          onClick={() => handleAddResultToSite(movie)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 hover:bg-[#171717] dark:hover:bg-white hover:text-white dark:hover:text-[#171717] text-[#171717] dark:text-neutral-100 rounded transition-colors whitespace-nowrap cursor-pointer disabled:opacity-70"
                        >
                          {addState === 'saved' ? (
                            <>
                              <Check className="w-3 h-3" />
                              <span>Added</span>
                            </>
                          ) : addState === 'saving' ? (
                            <Loader2 className="w-3 h-3 animate-spin" />
                          ) : (
                            <>
                              <Plus className="w-3 h-3" />
                              <span>Add to Site</span>
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>

            {sources.length > 0 && (
              <div className="pt-4 border-t border-neutral-200 dark:border-neutral-800 flex flex-wrap items-center gap-x-5 gap-y-1.5 text-xs">
                <span className="font-mono text-[#64748B] dark:text-slate-400">Sources:</span>
                {sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-[#171717] dark:text-neutral-200 hover:text-[#64748B] dark:hover:text-slate-400 underline underline-offset-4 max-w-[220px] truncate"
                  >
                    <span className="truncate">{src.title}</span>
                    <ArrowUpRight className="w-3 h-3 shrink-0" />
                  </a>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
