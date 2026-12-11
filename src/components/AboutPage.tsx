import { ArrowRight, Plus, Search } from 'lucide-react';
import { AppPage } from './HomePage';

interface AboutPageProps {
  movieCount: number;
  onNavigatePage: (page: AppPage) => void;
  onOpenAddMovie: () => void;
}

export function AboutPage({ movieCount, onNavigatePage, onOpenAddMovie }: AboutPageProps) {
  return (
    <section className="pt-24 pb-16 bg-white dark:bg-[#050505] min-h-[72vh] transition-colors duration-200">
      <div className="max-w-[1200px] mx-auto px-6 space-y-10">
        <div className="max-w-2xl space-y-3 border-b border-neutral-200 dark:border-neutral-800 pb-8">
          <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 tracking-wide">
            About the Archive
          </p>
          <h1 className="font-serif text-3xl sm:text-4xl font-semibold tracking-tight text-[#171717] dark:text-neutral-100 text-balance">
            Retro Movies — Movies that you can watch for free.
          </h1>
          <p className="text-sm sm:text-base text-[#64748B] dark:text-slate-400 leading-relaxed">
            Retro Movies organizes classic Kannada and Hindi Indian cinema available on public YouTube channels into a fast, distraction-free gallery with automatic descriptions, timeline chapters, and live community updates.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#111111] space-y-2">
            <p className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              01 · Curated &amp; Live
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#171717] dark:text-neutral-100">
              {movieCount} Free Films
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              From 1970s golden classics to 1990s Bengaluru neo-noir and Hindi cult cinema, every entry links directly to its full YouTube feature stream.
            </p>
          </div>

          <div className="p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#111111] space-y-2">
            <p className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              02 · OMDb &amp; YouTube
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#171717] dark:text-neutral-100">
              Automatic Metadata
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Searching or pasting a YouTube movie link automatically fills the title, release year, language, director, thumbnail, and plot description.
            </p>
          </div>

          <div className="p-6 border border-neutral-200 dark:border-neutral-800 rounded-xl bg-white dark:bg-[#111111] space-y-2">
            <p className="text-xs font-mono tabular-nums text-[#64748B] dark:text-slate-400">
              03 · Community Sync
            </p>
            <h2 className="font-serif text-xl font-semibold text-[#171717] dark:text-neutral-100">
              Shared Across Visitors
            </h2>
            <p className="text-xs sm:text-sm text-[#64748B] dark:text-slate-400 leading-relaxed">
              Any film you publish appears immediately in Recently Added, All Movies, and its matching Timeline decade chapter for everyone visiting the site.
            </p>
          </div>
        </div>

        <div className="pt-4 flex flex-wrap items-center gap-3">
          <button
            type="button"
            onClick={onOpenAddMovie}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add a Movie</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('search')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:border-[#171717] dark:hover:border-neutral-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400" />
            <span>Search OMDb &amp; YouTube</span>
          </button>

          <button
            type="button"
            onClick={() => onNavigatePage('home')}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-neutral-100 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <span>Back to Home</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </section>
  );
}
