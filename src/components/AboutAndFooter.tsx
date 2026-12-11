import { useEffect, useState } from 'react';
import { ArrowUp, Moon, Sun } from 'lucide-react';
import { AppPage } from './HomePage';

interface AboutAndFooterProps {
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onNavigatePage: (page: AppPage) => void;
}

export function AboutAndFooter({ theme, onToggleTheme, onNavigatePage }: AboutAndFooterProps) {
  const [showTop, setShowTop] = useState(false);

  useEffect(() => {
    const onScroll = () => {
      setShowTop(window.scrollY > 420);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  return (
    <>
      {/* Minimal One-Line Footer */}
      <footer className="border-t border-neutral-200 dark:border-neutral-800 bg-white dark:bg-[#050505] transition-colors duration-200">
        <div className="max-w-[1200px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B] dark:text-slate-400">
          <p className="whitespace-nowrap">
            © 2026 Retro Movies — Movies that you can watch for free.
          </p>

          <div className="flex flex-wrap items-center justify-center gap-6 whitespace-nowrap">
            <button
              type="button"
              onClick={() => onNavigatePage('home')}
              className="hover:text-[#171717] dark:hover:text-neutral-100 transition-colors cursor-pointer"
            >
              Home
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('timeline')}
              className="hover:text-[#171717] dark:hover:text-neutral-100 transition-colors cursor-pointer"
            >
              Timeline
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('search')}
              className="hover:text-[#171717] dark:hover:text-neutral-100 transition-colors cursor-pointer"
            >
              Search
            </button>
            <button
              type="button"
              onClick={() => onNavigatePage('about')}
              className="hover:text-[#171717] dark:hover:text-neutral-100 transition-colors cursor-pointer"
            >
              About
            </button>
            <button
              type="button"
              onClick={onToggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#171717] dark:hover:text-neutral-100 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" />
                  <span>Light</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" />
                  <span>Dark</span>
                </>
              )}
            </button>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-6 right-6 z-30 w-11 h-11 rounded-full bg-[#171717] text-white dark:bg-neutral-100 dark:text-[#171717] shadow-lg border border-neutral-700 dark:border-neutral-300 flex items-center justify-center hover:bg-neutral-800 dark:hover:bg-white transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-white ${
          showTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </>
  );
}
