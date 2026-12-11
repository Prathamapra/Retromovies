import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AboutAndFooter } from './components/AboutAndFooter';
import { AboutPage } from './components/AboutPage';
import { AddMovieModal, StorageMode } from './components/AddMovieModal';
import { AppPage, HomePage } from './components/HomePage';
import { LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { TimelineGallery } from './components/TimelineGallery';
import { WebSearchSection } from './components/WebSearchSection';
import { CURATED_MOVIES, RetroMovie, getDecadeForYear } from './data/retroMovies';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

const VALID_PAGES: AppPage[] = ['home', 'timeline', 'search', 'about'];

function getPageFromHash(): AppPage {
  if (typeof window === 'undefined') return 'home';
  const raw = window.location.hash.replace(/^#/, '').toLowerCase() as AppPage;
  return VALID_PAGES.includes(raw) ? raw : 'home';
}

function loadSavedViews(): Record<string, number> {
  if (typeof window === 'undefined') return {};
  try {
    const raw = localStorage.getItem('retro-movies-views');
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    const clean: Record<string, number> = {};
    for (const [k, v] of Object.entries(parsed)) {
      if (typeof v === 'number' && Number.isFinite(v) && v > 0) {
        clean[k] = v;
      }
    }
    return clean;
  } catch {
    return {};
  }
}

class ErrorBoundary extends Component<
  { children: ReactNode },
  { hasError: boolean; message: string }
> {
  constructor(props: { children: ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error('Retro Movies error boundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-white dark:bg-[#050505] text-[#171717] dark:text-neutral-100 flex items-center justify-center p-6">
          <div className="max-w-md border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#111111] rounded-xl p-6 text-center space-y-3">
            <h1 className="font-serif text-2xl font-semibold">Retro Movies</h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400">
              Something interrupted playback or data sync.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md cursor-pointer"
            >
              Reload Gallery
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

interface ApiMovieItem {
  id: string;
  title: string;
  year: number;
  language: string;
  director: string;
  youtubeId?: string;
  youtubeUrl: string;
  thumbnailUrl?: string;
  synopsis?: string;
  sourceLabel?: string;
  addedByName?: string;
  createdAt?: string;
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>('firebase');
  const [communityMovies, setCommunityMovies] = useState<RetroMovie[]>([]);
  const [activeMovie, setActiveMovie] = useState<RetroMovie | null>(null);
  const [activePlaylist, setActivePlaylist] = useState<RetroMovie[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [activePage, setActivePage] = useState<AppPage>(() => getPageFromHash());
  const [viewCounts, setViewCounts] = useState<Record<string, number>>(() => loadSavedViews());
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    if (typeof document !== 'undefined' && document.documentElement.classList.contains('dark')) {
      return 'dark';
    }
    return 'light';
  });
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    const onHashChange = () => {
      setActivePage(getPageFromHash());
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark');
    try {
      localStorage.setItem('retro-movies-theme', theme);
    } catch {
      // Ignore storage error in private contexts
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'));
  }, []);

  const navigateToPage = useCallback((page: AppPage) => {
    setActivePage(page);
    if (window.location.hash !== `#${page}`) {
      window.history.pushState(null, '', `#${page}`);
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
    if (page === 'search') {
      window.setTimeout(() => {
        searchInputRef.current?.focus();
      }, 150);
    }
  }, []);

  const recordMovieView = useCallback((movieId: string) => {
    setViewCounts((prev) => {
      const next = { ...prev, [movieId]: (prev[movieId] ?? 0) + 1 };
      try {
        localStorage.setItem('retro-movies-views', JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
      return next;
    });
  }, []);

  const fetchD1Movies = useCallback(async () => {
    try {
      const res = await fetch('/api/movies');
      if (!res.ok) return;
      const data = (await res.json()) as { provider?: string; movies?: ApiMovieItem[] };
      if (data.provider === 'd1') {
        setStorageMode('d1');
        const loaded: RetroMovie[] = (data.movies || []).map((item) => {
          const year = typeof item.year === 'number' ? item.year : 1995;
          const parsedCreatedAt = item.createdAt ? Date.parse(item.createdAt) : 0;
          return {
            id: item.id,
            title: item.title,
            year,
            decade: getDecadeForYear(year),
            language: item.language || 'Indian Cinema',
            director: item.director || 'Classic Archive',
            runtime: 'Full Feature',
            frameCode: 'D1',
            youtubeId: item.youtubeId || null,
            youtubeUrl: item.youtubeUrl,
            thumbnailUrl: item.thumbnailUrl || null,
            synopsis:
              item.synopsis?.trim() ||
              `${item.title} (${year}) is a classic ${item.language || 'Indian'} feature film${
                item.director && item.director !== 'Classic Archive'
                  ? ` directed by ${item.director}`
                  : ''
              }.`,
            curatorNote: item.sourceLabel || 'Community Addition',
            sourceLabel: item.sourceLabel || 'Community Addition',
            isCommunityAdded: true,
            addedByName: item.addedByName || 'Member',
            createdAtMs: Number.isNaN(parsedCreatedAt) ? 0 : parsedCreatedAt,
          };
        });
        setCommunityMovies(loaded);
      }
    } catch {
      // Keep default firebase mode when /api/movies is not D1
    }
  }, []);

  useEffect(() => {
    void fetchD1Movies();
  }, [fetchD1Movies]);

  useEffect(() => {
    if (storageMode !== 'firebase') return;
    return onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
  }, [storageMode]);

  useEffect(() => {
    if (storageMode !== 'firebase') return;
    const moviesRef = collection(db, 'movies');
    const liveQuery = query(moviesRef, orderBy('createdAt', 'desc'), limit(50));

    const unsubscribe = onSnapshot(
      liveQuery,
      (snapshot) => {
        const loaded: RetroMovie[] = snapshot.docs.map((snap) => {
          const data = snap.data();
          const year = typeof data.year === 'number' ? data.year : 1995;
          const createdAtMs =
            data.createdAt && typeof data.createdAt.toMillis === 'function'
              ? data.createdAt.toMillis()
              : 0;
          return {
            id: snap.id,
            title: String(data.title || 'Untitled'),
            year,
            decade: getDecadeForYear(year),
            language: String(data.language || 'Indian Cinema'),
            director: String(data.director || 'Classic Archive'),
            runtime: 'Full Feature',
            frameCode: 'ADD',
            youtubeId: data.youtubeId ? String(data.youtubeId) : null,
            youtubeUrl: String(data.youtubeUrl || ''),
            thumbnailUrl: data.thumbnailUrl ? String(data.thumbnailUrl) : null,
            synopsis:
              String(data.synopsis || '').trim() ||
              `${String(data.title || 'Untitled')} (${year}) is a classic ${String(
                data.language || 'Indian'
              )} feature film${
                data.director && String(data.director) !== 'Classic Archive'
                  ? ` directed by ${String(data.director)}`
                  : ''
              }.`,
            curatorNote: String(data.sourceLabel || 'Community Addition'),
            sourceLabel: String(data.sourceLabel || 'Community Addition'),
            isCommunityAdded: true,
            addedByUid: data.addedByUid ? String(data.addedByUid) : undefined,
            addedByName: data.addedByName ? String(data.addedByName) : 'Member',
            createdAtMs,
          };
        });
        setCommunityMovies(loaded);
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'movies');
      }
    );

    return unsubscribe;
  }, [storageMode]);

  const allMovies = useMemo(() => {
    const seenIds = new Set<string>();
    const combined: RetroMovie[] = [];

    for (const m of [...communityMovies, ...CURATED_MOVIES]) {
      const key = m.youtubeId || m.id;
      if (!seenIds.has(key)) {
        seenIds.add(key);
        combined.push({
          ...m,
          views: viewCounts[m.id] ?? 0,
        });
      }
    }
    return combined;
  }, [communityMovies, viewCounts]);

  const handleSelectMovie = useCallback(
    (movie: RetroMovie, list: RetroMovie[]) => {
      recordMovieView(movie.id);
      setActivePlaylist(list);
      setActiveMovie(movie);
    },
    [recordMovieView]
  );

  const handleRemoveMovie = async (movieId: string) => {
    if (storageMode === 'd1') {
      try {
        const res = await fetch(`/api/movies?id=${encodeURIComponent(movieId)}`, {
          method: 'DELETE',
        });
        if (res.ok) {
          void fetchD1Movies();
        }
      } catch (err) {
        console.error('Failed to delete movie from D1:', err);
      }
      return;
    }

    try {
      await deleteDoc(doc(db, 'movies', movieId));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `movies/${movieId}`);
    }
  };

  return (
    <ErrorBoundary>
      <div className="min-h-screen bg-white dark:bg-[#050505] text-[#171717] dark:text-neutral-100 flex flex-col transition-colors duration-200">
        <Navbar
          activePage={activePage}
          onNavigatePage={navigateToPage}
          theme={theme}
          onToggleTheme={toggleTheme}
          onOpenAddMovie={() => setAddModalOpen(true)}
        />

        <main className="flex-1">
          {activePage === 'home' && (
            <HomePage
              movies={allMovies}
              currentUser={user}
              storageMode={storageMode}
              theme={theme}
              onToggleTheme={toggleTheme}
              onNavigatePage={navigateToPage}
              onSelectMovie={handleSelectMovie}
              onWatchLinkClick={recordMovieView}
              onOpenAddMovie={() => setAddModalOpen(true)}
              onRemoveMovie={handleRemoveMovie}
            />
          )}

          {activePage === 'timeline' && (
            <TimelineGallery
              movies={allMovies}
              currentUser={user}
              storageMode={storageMode}
              theme={theme}
              onToggleTheme={toggleTheme}
              onSelectMovie={handleSelectMovie}
              onWatchLinkClick={recordMovieView}
              onOpenAddMovie={() => setAddModalOpen(true)}
              onRemoveMovie={handleRemoveMovie}
            />
          )}

          {activePage === 'search' && (
            <WebSearchSection
              inputRef={searchInputRef}
              currentUser={user}
              storageMode={storageMode}
              onSelectMovie={handleSelectMovie}
              onMovieAdded={() => {
                if (storageMode === 'd1') void fetchD1Movies();
              }}
            />
          )}

          {activePage === 'about' && (
            <AboutPage
              movieCount={allMovies.length}
              onNavigatePage={navigateToPage}
              onOpenAddMovie={() => setAddModalOpen(true)}
            />
          )}
        </main>

        <AboutAndFooter
          theme={theme}
          onToggleTheme={toggleTheme}
          onNavigatePage={navigateToPage}
        />

        <LightboxModal
          movie={activeMovie}
          playlist={activePlaylist}
          onClose={() => setActiveMovie(null)}
          onWatchLinkClick={recordMovieView}
          onNavigate={(next) => {
            recordMovieView(next.id);
            setActiveMovie(next);
          }}
        />

        <AddMovieModal
          open={addModalOpen}
          user={user}
          storageMode={storageMode}
          onClose={() => setAddModalOpen(false)}
          onAdded={() => {
            if (storageMode === 'd1') void fetchD1Movies();
            navigateToPage('home');
          }}
        />
      </div>
    </ErrorBoundary>
  );
}
