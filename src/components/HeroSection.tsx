import { useEffect, useState } from 'react';
import { Moon, Plus, Search, Sun } from 'lucide-react';
import { RetroMovie } from '../data/retroMovies';

interface HeroSectionProps {
  movies: RetroMovie[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onJumpToSearch: () => void;
  onOpenAddMovie: () => void;
}

export function HeroSection({
  movies,
  theme,
  onToggleTheme,
  onJumpToSearch,
  onOpenAddMovie,
}: HeroSectionProps) {
  const [parallaxOffset, setParallaxOffset] = useState(0);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  useEffect(() => {
    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (mediaQuery.matches) return;

    let rafId = 0;
    const handleScroll = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        const y = Math.min(window.scrollY, 500);
        setParallaxOffset(y * 0.12);
      });
    };

    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('scroll', handleScroll);
    };
  }, []);

  const marqueeTitles = movies.slice(0, 14).map((m) => `${m.title} (${m.year}) · ${m.language}`);

  return (
    <section
      id="top"
      className="hero-animated-bg pt-18 border-b border-neutral-200 dark:border-neutral-800 transition-colors duration-200"
    >
      <div className="max-w-[1200px] mx-auto px-6 py-6 lg:py-8">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-10 items-center">
          {/* Compact Typographic Identity */}
          <div className="lg:col-span-7 flex flex-col justify-center">
            <p className="text-xs font-medium text-[#64748B] dark:text-slate-400 tracking-wide mb-1.5">
              Movies that you can watch for free.
            </p>
            <h1 className="font-serif text-[clamp(1.85rem,3.2vw,2.75rem)] font-semibold leading-[1.12] tracking-tight text-[#171717] dark:text-neutral-100 text-balance mb-3">
              Retro Movies — Classic Kannada &amp; Hindi Cinema
            </h1>
            <p className="text-sm text-[#64748B] dark:text-slate-400 leading-relaxed max-w-xl mb-5 dark:tracking-[0.005em]">
              Direct YouTube screenings of Indian cinema classics—watch{' '}
              <span className="text-[#171717] dark:text-neutral-100">Vaastav</span>,{' '}
              <span className="text-[#171717] dark:text-neutral-100">Upendra</span>, and{' '}
              <span className="text-[#171717] dark:text-neutral-100">Swastik</span>, search OMDb &amp;
              YouTube, or add movies you watch to update the archive.
            </p>

            <div className="flex flex-wrap items-center gap-3">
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
                onClick={onJumpToSearch}
                className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:border-[#171717] dark:hover:border-neutral-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Search className="w-3.5 h-3.5 text-[#64748B] dark:text-slate-400" />
                <span>Search Movies</span>
              </button>

              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-[#171717] dark:text-neutral-100 bg-white dark:bg-neutral-900 border border-neutral-300 dark:border-neutral-700 rounded-md hover:border-[#171717] dark:hover:border-neutral-400 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {theme === 'dark' ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-neutral-300" />
                    <span>Light Mode</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5 text-[#64748B]" />
                    <span>Dark Mode</span>
                  </>
                )}
              </button>
            </div>
          </div>

          {/* Compact Parallax Visual */}
          <div className="lg:col-span-5">
            <div className="relative w-full h-[160px] sm:h-[190px] rounded-xl overflow-hidden border border-neutral-200 dark:border-neutral-800 bg-[#171717]">
              {!heroImgFailed ? (
                <img
                  src="/assets/aistudio/image_d0474240.png"
                  alt="Classic Indian cinema film still featured in Retro Movies"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgFailed(true)}
                  style={{ transform: `translate3d(0, ${parallaxOffset}px, 0) scale(1.06)` }}
                  className="w-full h-full object-cover object-[50%_18%] grayscale contrast-110 transition-transform duration-75 ease-out will-change-transform"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center text-white text-sm font-serif">
                  Retro Movies
                </div>
              )}
              <div className="absolute inset-x-0 bottom-0 px-4 py-2.5 bg-gradient-to-t from-black/80 to-transparent text-white flex items-center justify-between text-[11px] font-mono tabular-nums">
                <span>Kannada &amp; Hindi Vault</span>
                <span>{movies.length} Films</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Slim Dynamic Marquee */}
      <div className="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/70 overflow-hidden py-2 transition-colors duration-200">
        <div className="marquee-track text-[11px] font-mono text-[#64748B] dark:text-slate-400">
          {[0, 1].map((dup) => (
            <div key={dup} className="flex items-center gap-5 pr-5 whitespace-nowrap">
              {marqueeTitles.map((item) => (
                <span key={`${dup}-${item}`} className="inline-flex items-center gap-5">
                  <span>{item}</span>
                  <span aria-hidden="true" className="text-neutral-300 dark:text-neutral-700">
                    /
                  </span>
                </span>
              ))}
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
