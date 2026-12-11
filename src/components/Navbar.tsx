import { useEffect, useState } from 'react';
import { Menu, Moon, Plus, Sun, X } from 'lucide-react';
import { AppPage } from './HomePage';

interface NavbarProps {
  activePage: AppPage;
  onNavigatePage: (page: AppPage) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpenAddMovie: () => void;
}

const NAV_LINKS: Array<{ label: string; page: AppPage }> = [
  { label: 'Home', page: 'home' },
  { label: 'Timeline', page: 'timeline' },
  { label: 'Search', page: 'search' },
  { label: 'About', page: 'about' },
];

export function Navbar({
  activePage,
  onNavigatePage,
  theme,
  onToggleTheme,
  onOpenAddMovie,
}: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handlePageClick = (page: AppPage) => {
    setMenuOpen(false);
    onNavigatePage(page);
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-14 bg-white/95 dark:bg-[#050505]/90 backdrop-blur-sm border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200">
      <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#home"
          onClick={(e) => {
            e.preventDefault();
            handlePageClick('home');
          }}
          className="font-serif text-lg font-semibold tracking-tight text-[#171717] dark:text-neutral-100 whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717] dark:focus-visible:outline-white"
        >
          Retro Movies
        </a>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-[#64748B] dark:text-slate-400"
        >
          {NAV_LINKS.map((item) => {
            const isActive = activePage === item.page;
            return (
              <a
                key={item.page}
                href={`#${item.page}`}
                aria-current={isActive ? 'page' : undefined}
                onClick={(e) => {
                  e.preventDefault();
                  handlePageClick(item.page);
                }}
                className={`relative py-1 transition-colors duration-150 whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:bg-[#171717] dark:after:bg-white after:transition-all after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717] dark:focus-visible:outline-white ${
                  isActive
                    ? 'text-[#171717] dark:text-white after:w-full'
                    : 'text-[#64748B] dark:text-slate-400 hover:text-[#171717] dark:hover:text-white after:w-0 hover:after:w-full'
                }`}
              >
                {item.label}
              </a>
            );
          })}
        </nav>

        {/* Zone 3: Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAddMovie();
            }}
            className="hidden md:inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] dark:focus-visible:outline-white"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Movie</span>
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#171717] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-800 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-white dark:bg-[#0a0a0a] border-b border-neutral-200 dark:border-neutral-800 shadow-lg">
          <nav aria-label="Mobile navigation" className="px-6 py-3 flex flex-col gap-1">
            {NAV_LINKS.map((item) => {
              const isActive = activePage === item.page;
              return (
                <a
                  key={item.page}
                  href={`#${item.page}`}
                  aria-current={isActive ? 'page' : undefined}
                  onClick={(e) => {
                    e.preventDefault();
                    handlePageClick(item.page);
                  }}
                  className={`min-h-[44px] flex items-center justify-between text-sm border-b border-neutral-100 dark:border-neutral-800/80 last:border-b-0 ${
                    isActive
                      ? 'font-semibold text-[#171717] dark:text-white'
                      : 'font-medium text-[#64748B] dark:text-slate-400'
                  }`}
                >
                  <span>{item.label}</span>
                  {isActive && <span className="text-[11px] font-mono">Current</span>}
                </a>
              );
            })}
            <button
              type="button"
              onClick={onToggleTheme}
              className="mt-2 min-h-[44px] w-full flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-[#171717] dark:text-neutral-100 border border-neutral-200 dark:border-neutral-700 rounded-md hover:bg-neutral-50 dark:hover:bg-neutral-900 transition-colors cursor-pointer"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
              <span>{theme === 'dark' ? 'Switch to Light Mode' : 'Switch to Dark Mode'}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAddMovie();
              }}
              className="mt-2 min-h-[44px] w-full flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#171717] text-white dark:bg-white dark:text-[#171717] rounded-md hover:bg-neutral-800 dark:hover:bg-neutral-200 transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>Add Movie</span>
            </button>
          </nav>
        </div>
      )}
    </header>
  );
}
