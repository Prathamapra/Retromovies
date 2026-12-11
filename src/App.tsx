/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, ErrorInfo, ReactNode, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AboutAndFooter } from './components/AboutAndFooter';
import { AddMovieModal, StorageMode } from './components/AddMovieModal';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { TimelineGallery } from './components/TimelineGallery';
import { WebSearchSection } from './components/WebSearchSection';
import { CURATED_MOVIES, RetroMovie, getDecadeForYear } from './data/retroMovies';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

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
        <div className="min-h-screen bg-white text-[#171717] flex items-center justify-center p-6">
          <div className="max-w-md border border-neutral-200 rounded-xl p-6 text-center space-y-3">
            <h1 className="font-serif text-2xl font-semibold">Retro Movies</h1>
            <p className="text-sm text-[#64748B]">Something interrupted playback or data sync.</p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-4 py-2 text-xs font-medium bg-[#171717] text-white rounded-md cursor-pointer"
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
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [storageMode, setStorageMode] = useState<StorageMode>('firebase');
  const [communityMovies, setCommunityMovies] = useState<RetroMovie[]>([]);
  const [activeMovie, setActiveMovie] = useState<RetroMovie | null>(null);
  const [activePlaylist, setActivePlaylist] = useState<RetroMovie[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  const fetchD1Movies = useCallback(async () => {
    try {
      const res = await fetch('/api/movies');
      if (!res.ok) return;
      const data = (await res.json()) as { provider?: string; movies?: ApiMovieItem[] };
      if (data.provider === 'd1') {
        setStorageMode('d1');
        const loaded: RetroMovie[] = (data.movies || []).map((item) => {
          const year = typeof item.year === 'number' ? item.year : 1995;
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
        combined.push(m);
      }
    }
    return combined;
  }, [communityMovies]);

  const handleSelectMovie = (movie: RetroMovie, list: RetroMovie[]) => {
    setActivePlaylist(list);
    setActiveMovie(movie);
  };

  const handleJumpToSearch = () => {
    const el = document.querySelector('#web-search');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    window.setTimeout(() => {
      searchInputRef.current?.focus();
    }, 350);
  };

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
      <div className="min-h-screen bg-white text-[#171717] flex flex-col">
        <Navbar onOpenAddMovie={() => setAddModalOpen(true)} />

        <main className="flex-1">
          <HeroSection
            movies={allMovies}
            onJumpToSearch={handleJumpToSearch}
            onOpenAddMovie={() => setAddModalOpen(true)}
          />

          <TimelineGallery
            movies={allMovies}
            currentUser={user}
            storageMode={storageMode}
            onSelectMovie={handleSelectMovie}
            onOpenAddMovie={() => setAddModalOpen(true)}
            onRemoveMovie={handleRemoveMovie}
          />

          <WebSearchSection
            inputRef={searchInputRef}
            currentUser={user}
            storageMode={storageMode}
            onSelectMovie={handleSelectMovie}
            onMovieAdded={() => {
              if (storageMode === 'd1') void fetchD1Movies();
            }}
          />

          <AboutAndFooter />
        </main>

        <LightboxModal
          movie={activeMovie}
          playlist={activePlaylist}
          onClose={() => setActiveMovie(null)}
          onNavigate={(next) => setActiveMovie(next)}
        />

        <AddMovieModal
          open={addModalOpen}
          user={user}
          storageMode={storageMode}
          onClose={() => setAddModalOpen(false)}
          onAdded={() => {
            if (storageMode === 'd1') void fetchD1Movies();
            const archive = document.querySelector('#archive');
            archive?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>
    </ErrorBoundary>
  );
}
