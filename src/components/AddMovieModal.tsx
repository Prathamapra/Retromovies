import { FormEvent, useState } from 'react';
import { User } from 'firebase/auth';
import { doc, serverTimestamp, setDoc } from 'firebase/firestore';
import { Check, Loader2, Search, X } from 'lucide-react';
import { OperationType, db, handleFirestoreError, signInWithGoogle } from '../firebase';
import { ytThumb, ytWatch } from '../data/retroMovies';

export type StorageMode = 'firebase' | 'd1';

interface AddMovieModalProps {
  open: boolean;
  user: User | null;
  storageMode: StorageMode;
  onClose: () => void;
  onAdded?: (title: string) => void;
}

function extractClientYoutubeId(input: string): string | null {
  const trimmed = input.trim();
  if (/^[A-Za-z0-9_-]{11}$/.test(trimmed)) return trimmed;
  const patterns = [
    /(?:youtube\.com\/watch\?v=|youtu\.be\/|youtube\.com\/embed\/|youtube\.com\/shorts\/|youtube\.com\/live\/|youtube-nocookie\.com\/embed\/)([A-Za-z0-9_-]{11})/,
    /[?&]v=([A-Za-z0-9_-]{11})/,
  ];
  for (const pattern of patterns) {
    const match = trimmed.match(pattern);
    if (match?.[1]) return match[1];
  }
  return null;
}

export async function saveMovieToSiteCatalog(params: {
  title: string;
  year: number;
  language: string;
  director: string;
  youtubeId: string;
  synopsis: string;
  sourceLabel: string;
  storageMode: StorageMode;
  user: User | null;
  addedByName?: string;
}) {
  if (params.storageMode === 'd1') {
    const res = await fetch('/api/movies', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        title: params.title.trim().slice(0, 140),
        year: Math.min(2030, Math.max(1930, Math.round(params.year))),
        language: params.language.trim().slice(0, 40) || 'Indian Cinema',
        director: (params.director.trim() || 'Classic Archive').slice(0, 100),
        youtubeId: params.youtubeId,
        synopsis: (
          params.synopsis.trim() ||
          `Classic ${params.language} feature film added by the Retro Movies community.`
        ).slice(0, 400),
        sourceLabel: (params.sourceLabel.trim() || 'Community Addition').slice(0, 120),
        addedByName: (params.addedByName?.trim() || 'Community Member').slice(0, 80),
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || 'Could not save movie to Cloudflare D1.');
    }
    return;
  }

  if (!params.user) {
    throw new Error('Sign in with Google to publish.');
  }

  const safeIdSlug = params.title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 40);
  const docId = `${safeIdSlug || 'movie'}-${params.year}-${params.youtubeId}`.slice(0, 120);

  const payload = {
    title: params.title.trim().slice(0, 140),
    year: Math.min(2030, Math.max(1930, Math.round(params.year))),
    language: params.language.trim().slice(0, 40) || 'Indian Cinema',
    director: (params.director.trim() || 'Classic Archive').slice(0, 100),
    youtubeId: params.youtubeId,
    youtubeUrl: ytWatch(params.youtubeId),
    thumbnailUrl: ytThumb(params.youtubeId),
    synopsis: (
      params.synopsis.trim() ||
      `Classic ${params.language} feature film added by the Retro Movies community.`
    ).slice(0, 400),
    sourceLabel: (params.sourceLabel.trim() || 'Community Addition').slice(0, 120),
    addedByUid: params.user.uid,
    addedByName: (params.user.displayName || 'Community Member').slice(0, 80),
    createdAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'movies', docId), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `movies/${docId}`);
  }
}

export function AddMovieModal({
  open,
  user,
  storageMode,
  onClose,
  onAdded,
}: AddMovieModalProps) {
  const [lookupInput, setLookupInput] = useState('');
  const [resolving, setResolving] = useState(false);
  const [saving, setSaving] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState(false);

  const [title, setTitle] = useState('');
  const [year, setYear] = useState('1999');
  const [language, setLanguage] = useState('Kannada');
  const [director, setDirector] = useState('');
  const [youtubeId, setYoutubeId] = useState('');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [synopsis, setSynopsis] = useState('');
  const [synopsisTouched, setSynopsisTouched] = useState(false);
  const [contributorName, setContributorName] = useState('');

  if (!open) return null;

  const resolveInput = async (
    rawQuery: string,
    titleHint?: string
  ): Promise<{ youtubeId: string; synopsis?: string; suggestedTitle?: string; director?: string } | null> => {
    const query = rawQuery.trim();
    if (query.length < 2) {
      setError('Enter a movie name or paste a YouTube watch link first.');
      return null;
    }

    const clientDirectId = extractClientYoutubeId(query);
    if (clientDirectId) {
      setYoutubeId(clientDirectId);
      setThumbnailUrl(ytThumb(clientDirectId));
    }

    setResolving(true);
    setError(null);
    try {
      const res = await fetch('/api/resolve-movie', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          input: query,
          language,
          title: (titleHint ?? title).trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        if (clientDirectId) {
          return { youtubeId: clientDirectId };
        }
        throw new Error(data.error || 'Could not resolve that YouTube movie.');
      }
      setYoutubeId(data.youtubeId);
      setThumbnailUrl(data.thumbnailUrl);
      if (!title.trim() && data.suggestedTitle && data.suggestedTitle !== query) {
        setTitle(String(data.suggestedTitle).split('|')[0].trim().slice(0, 120));
      }
      if (data.suggestedYear && Number(data.suggestedYear) >= 1930 && Number(data.suggestedYear) <= 2030) {
        setYear(String(data.suggestedYear));
      }
      if (
        data.suggestedLanguage &&
        ['Kannada', 'Hindi', 'Tamil', 'Telugu', 'Malayalam', 'Marathi'].includes(
          String(data.suggestedLanguage)
        )
      ) {
        setLanguage(String(data.suggestedLanguage));
      }
      if ((!director.trim() || director === 'Classic Archive') && (data.director || data.channelName)) {
        setDirector(String(data.director || data.channelName).slice(0, 80));
      }
      if ((!synopsisTouched || !synopsis.trim()) && data.synopsis) {
        setSynopsis(String(data.synopsis).slice(0, 400));
      }
      return {
        youtubeId: String(data.youtubeId),
        synopsis: data.synopsis ? String(data.synopsis) : undefined,
        suggestedTitle: data.suggestedTitle ? String(data.suggestedTitle) : undefined,
        director: data.director ? String(data.director) : undefined,
      };
    } catch (err: unknown) {
      if (clientDirectId) {
        return { youtubeId: clientDirectId };
      }
      setError(err instanceof Error ? err.message : 'Unable to resolve YouTube video.');
      return null;
    } finally {
      setResolving(false);
    }
  };

  const handleResolve = async () => {
    await resolveInput(lookupInput.trim() || title.trim());
  };

  const handleLookupChange = (value: string) => {
    setLookupInput(value);
    const directId = extractClientYoutubeId(value);
    if (directId) {
      setYoutubeId(directId);
      setThumbnailUrl(ytThumb(directId));
      setError(null);
      if (!title.trim() || !synopsis.trim()) {
        void resolveInput(value);
      }
    }
  };

  const handleSignIn = async () => {
    setSigningIn(true);
    setError(null);
    try {
      await signInWithGoogle();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Sign-in cancelled.');
    } finally {
      setSigningIn(false);
    }
  };

  const canPublishDirectly = storageMode === 'd1' || Boolean(user);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!canPublishDirectly) {
      await handleSignIn();
      return;
    }

    let finalYoutubeId = youtubeId.trim() || extractClientYoutubeId(lookupInput) || '';
    let resolvedSynopsis = synopsis.trim();
    let resolvedTitle = title.trim();
    let resolvedDirector = director.trim();

    if (!/^[a-zA-Z0-9_-]{11}$/.test(finalYoutubeId)) {
      const resolved = await resolveInput(lookupInput.trim() || resolvedTitle);
      if (!resolved) return;
      finalYoutubeId = resolved.youtubeId;
      if (!resolvedSynopsis && resolved.synopsis) resolvedSynopsis = resolved.synopsis;
      if (!resolvedTitle && resolved.suggestedTitle) resolvedTitle = resolved.suggestedTitle;
      if (!resolvedDirector && resolved.director) resolvedDirector = resolved.director;
    } else if (!resolvedSynopsis) {
      const resolved = await resolveInput(
        `https://www.youtube.com/watch?v=${finalYoutubeId}`,
        resolvedTitle
      );
      if (resolved?.synopsis) resolvedSynopsis = resolved.synopsis;
      if (!resolvedTitle && resolved?.suggestedTitle) resolvedTitle = resolved.suggestedTitle;
      if (!resolvedDirector && resolved?.director) resolvedDirector = resolved.director;
    }

    if (!resolvedTitle) {
      setError('Please enter the movie name.');
      return;
    }

    const parsedYear = Number.parseInt(year, 10);
    if (Number.isNaN(parsedYear) || parsedYear < 1930 || parsedYear > 2030) {
      setError('Enter a valid release year between 1930 and 2030.');
      return;
    }

    const fallbackDescription = `${resolvedTitle} (${parsedYear}) is a classic ${language} feature film${
      resolvedDirector && resolvedDirector !== 'Classic Archive' ? ` directed by ${resolvedDirector}` : ''
    }, available to watch free on YouTube.`;

    setSaving(true);
    setError(null);
    try {
      await saveMovieToSiteCatalog({
        title: resolvedTitle,
        year: parsedYear,
        language,
        director: resolvedDirector || 'Classic Archive',
        youtubeId: finalYoutubeId,
        synopsis: resolvedSynopsis || fallbackDescription,
        sourceLabel: 'Community Addition',
        storageMode,
        user,
        addedByName: contributorName || undefined,
      });
      setSavedNotice(true);
      onAdded?.(resolvedTitle);
      setTimeout(() => {
        setSavedNotice(false);
        setTitle('');
        setLookupInput('');
        setDirector('');
        setYoutubeId('');
        setThumbnailUrl('');
        setSynopsis('');
        setSynopsisTouched(false);
        onClose();
      }, 700);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Could not publish movie.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Add a retro movie to the site"
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-xs flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-lg bg-white dark:bg-[#111111] text-[#171717] dark:text-neutral-100 rounded-xl border border-neutral-200 dark:border-neutral-800 shadow-2xl overflow-hidden max-h-[92vh] flex flex-col"
      >
        <div className="px-5 py-4 border-b border-neutral-200 dark:border-neutral-800 flex items-center justify-between">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#171717] dark:text-neutral-100">
              Add a Movie
            </h2>
            <p className="text-xs text-[#64748B] dark:text-slate-400">
              Movies you add update the Retro Movies gallery across the site.
            </p>
          </div>
          <button
            type="button"
            aria-label="Close modal"
            onClick={onClose}
            className="w-9 h-9 inline-flex items-center justify-center rounded-md border border-neutral-200 dark:border-neutral-800 hover:bg-neutral-100 dark:hover:bg-neutral-800 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-5 space-y-4 overflow-y-auto">
          {/* Step 1: Lookup by Movie Name or YouTube URL */}
          <div>
            <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1.5">
              Movie Name or YouTube URL
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={lookupInput}
                onChange={(e) => handleLookupChange(e.target.value)}
                placeholder="e.g. Mungaru Male or https://youtube.com/watch?v=..."
                className="flex-1 min-h-[40px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              />
              <button
                type="button"
                onClick={handleResolve}
                disabled={resolving}
                className="min-h-[40px] px-3.5 py-2 text-xs font-medium bg-neutral-100 dark:bg-neutral-800 text-[#171717] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-md hover:bg-neutral-200 dark:hover:bg-neutral-700 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {resolving ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Search className="w-3.5 h-3.5" />
                )}
                <span>Find Link</span>
              </button>
            </div>
          </div>

          {/* Live Thumbnail Preview */}
          {thumbnailUrl && (
            <div className="flex items-center gap-3 p-2.5 bg-neutral-50 dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-800 rounded-lg">
              <img
                src={thumbnailUrl}
                alt="Resolved movie thumbnail"
                referrerPolicy="no-referrer"
                className="w-24 aspect-video object-cover rounded bg-[#171717] shrink-0"
              />
              <div className="min-w-0">
                <p className="text-xs font-medium text-[#171717] dark:text-neutral-100 truncate">
                  Direct YouTube Stream Attached
                </p>
                <p className="text-[11px] font-mono text-[#64748B] dark:text-slate-400 truncate">
                  youtube.com/watch?v={youtubeId}
                </p>
              </div>
            </div>
          )}

          {/* Metadata Fields */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
                Movie Title
              </label>
              <input
                type="text"
                required
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Mungaru Male"
                className="w-full min-h-[40px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
                Year
              </label>
              <input
                type="number"
                required
                min={1930}
                max={2030}
                value={year}
                onChange={(e) => setYear(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm font-mono tabular-nums text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
                Language
              </label>
              <select
                value={language}
                onChange={(e) => setLanguage(e.target.value)}
                className="w-full min-h-[40px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              >
                <option value="Kannada">Kannada</option>
                <option value="Hindi">Hindi</option>
                <option value="Tamil">Tamil</option>
                <option value="Telugu">Telugu</option>
                <option value="Malayalam">Malayalam</option>
                <option value="Marathi">Marathi</option>
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
                Director / Channel
              </label>
              <input
                type="text"
                value={director}
                onChange={(e) => setDirector(e.target.value)}
                placeholder="e.g. Yograj Bhat"
                className="w-full min-h-[40px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
              Description{' '}
              <span className="font-normal text-[#64748B] dark:text-slate-400">(auto-filled)</span>
            </label>
            <textarea
              rows={2}
              maxLength={400}
              value={synopsis}
              onChange={(e) => {
                setSynopsis(e.target.value);
                setSynopsisTouched(Boolean(e.target.value.trim()));
              }}
              placeholder="Automatically fetched when you find a movie or paste a YouTube link..."
              className="w-full px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
            />
          </div>

          {storageMode === 'd1' && (
            <div>
              <label className="block text-xs font-medium text-[#171717] dark:text-neutral-200 mb-1">
                Your Name (optional)
              </label>
              <input
                type="text"
                maxLength={80}
                value={contributorName}
                onChange={(e) => setContributorName(e.target.value)}
                placeholder="Community Member"
                className="w-full min-h-[40px] px-3 py-2 text-sm text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-200 dark:border-neutral-700 rounded-md placeholder:text-[#64748B] dark:placeholder:text-slate-500 focus:outline-none focus:border-[#171717] dark:focus:border-neutral-300"
              />
            </div>
          )}

          {error && (
            <p
              role="alert"
              className="text-xs text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-900 rounded-md p-2.5"
            >
              {error}
            </p>
          )}

          <div className="pt-2 border-t border-neutral-100 dark:border-neutral-800 flex items-center justify-between gap-3">
            {storageMode === 'd1' ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                Synced directly with Cloudflare D1
              </p>
            ) : user ? (
              <p className="text-xs text-[#64748B] dark:text-slate-400 truncate">
                Publishing as{' '}
                <span className="text-[#171717] dark:text-neutral-100 font-medium">
                  {user.displayName || user.email}
                </span>
              </p>
            ) : (
              <p className="text-xs text-[#64748B] dark:text-slate-400">
                Google sign-in required to publish
              </p>
            )}

            {canPublishDirectly ? (
              <button
                type="submit"
                disabled={saving || savedNotice}
                className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {savedNotice ? (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Added to Site</span>
                  </>
                ) : saving ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Publishing...</span>
                  </>
                ) : (
                  <span>Publish to Site</span>
                )}
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={signingIn}
                className="min-h-[40px] px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 disabled:opacity-60 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
              >
                {signingIn ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
                <span>Sign in with Google</span>
              </button>
            )}
          </div>
        </form>
      </div>
    </div>
  );
}
