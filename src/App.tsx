/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, ErrorInfo, ReactNode, useEffect, useMemo, useRef, useState } from 'react';
import { User, onAuthStateChanged } from 'firebase/auth';
import { collection, deleteDoc, doc, limit, onSnapshot, orderBy, query } from 'firebase/firestore';
import { AboutAndFooter } from './components/AboutAndFooter';
import { AddMovieModal } from './components/AddMovieModal';
import { HeroSection } from './components/HeroSection';
import { LightboxModal } from './components/LightboxModal';
import { Navbar } from './components/Navbar';
import { TimelineGallery } from './components/TimelineGallery';
import { WebSearchSection } from './components/WebSearchSection';
import { CURATED_MOVIES, RetroMovie, getDecadeForYear } from './data/retroMovies';
import { OperationType, auth, db, handleFirestoreError } from './firebase';

class ErrorBoundary extends Component<{ children: ReactNode }, { hasError: boolean; message: string }> {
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

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [communityMovies, setCommunityMovies] = useState<RetroMovie[]>([]);
  const [activeMovie, setActiveMovie] = useState<RetroMovie | null>(null);
  const [activePlaylist, setActivePlaylist] = useState<RetroMovie[]>([]);
  const [addModalOpen, setAddModalOpen] = useState(false);
  const searchInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (firebaseUser) => {
      setUser(firebaseUser);
    });
  }, []);

  useEffect(() => {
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
            synopsis: String(data.synopsis || ''),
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
  }, []);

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
            onSelectMovie={handleSelectMovie}
            onOpenAddMovie={() => setAddModalOpen(true)}
            onRemoveMovie={handleRemoveMovie}
          />

          <WebSearchSection
            inputRef={searchInputRef}
            currentUser={user}
            onSelectMovie={handleSelectMovie}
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
          onClose={() => setAddModalOpen(false)}
          onAdded={() => {
            const archive = document.querySelector('#archive');
            archive?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
        />
      </div>
    </ErrorBoundary>
  );
}
