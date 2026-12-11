import { useEffect, useState } from 'react';
import { Menu, Plus, X } from 'lucide-react';

interface NavbarProps {
  onOpenAddMovie: () => void;
}

const NAV_LINKS = [
  { label: 'Archive', href: '#archive' },
  { label: 'Timeline', href: '#timeline' },
  { label: 'Web Search', href: '#web-search' },
  { label: 'About', href: '#about' },
];

export function Navbar({ onOpenAddMovie }: NavbarProps) {
  const [menuOpen, setMenuOpen] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleLinkClick = (href: string) => {
    setMenuOpen(false);
    const target = document.querySelector(href);
    if (target) {
      target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <header className="fixed top-0 inset-x-0 z-40 h-14 bg-white/95 backdrop-blur-sm border-b border-neutral-200">
      <div className="max-w-[1200px] mx-auto h-full px-6 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setMenuOpen(false);
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          className="font-serif text-lg font-semibold tracking-tight text-[#171717] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717]"
        >
          Retro Movies
        </a>

        {/* Zone 2: Concise Single-Line Nav Links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-xs font-medium text-[#64748B]"
        >
          {NAV_LINKS.map((item) => (
            <a
              key={item.href}
              href={item.href}
              onClick={(e) => {
                e.preventDefault();
                handleLinkClick(item.href);
              }}
              className="relative py-1 text-[#64748B] hover:text-[#171717] transition-colors duration-150 whitespace-nowrap shrink-0 after:content-[''] after:absolute after:left-0 after:bottom-0 after:h-px after:w-0 after:bg-[#171717] hover:after:w-full after:transition-all after:duration-200 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#171717]"
            >
              {item.label}
            </a>
          ))}
        </nav>

        {/* Zone 3: Primary Action + Mobile Hamburger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => {
              setMenuOpen(false);
              onOpenAddMovie();
            }}
            className="hidden md:inline-flex items-center justify-center gap-1.5 px-3.5 py-1.5 text-xs font-medium bg-[#171717] text-white rounded-md hover:bg-neutral-800 active:scale-[0.98] transition-all duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717]"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Movie</span>
          </button>

          <button
            type="button"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-10 h-10 text-[#171717] border border-neutral-200 rounded-md hover:bg-neutral-50 transition-colors cursor-pointer"
          >
            {menuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Responsive Mobile Drawer */}
      {menuOpen && (
        <div className="md:hidden bg-white border-b border-neutral-200 shadow-lg">
          <nav aria-label="Mobile navigation" className="px-6 py-3 flex flex-col gap-1">
            {NAV_LINKS.map((item) => (
              <a
                key={item.href}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  handleLinkClick(item.href);
                }}
                className="min-h-[44px] flex items-center text-sm font-medium text-[#171717] border-b border-neutral-100 last:border-b-0"
              >
                {item.label}
              </a>
            ))}
            <button
              type="button"
              onClick={() => {
                setMenuOpen(false);
                onOpenAddMovie();
              }}
              className="mt-2 min-h-[44px] w-full flex items-center justify-center gap-1.5 px-4 py-2 text-sm font-medium bg-[#171717] text-white rounded-md hover:bg-neutral-800 transition-colors cursor-pointer"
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
