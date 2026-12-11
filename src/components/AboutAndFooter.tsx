import { useEffect, useState } from 'react';
import { ArrowUp } from 'lucide-react';

export function AboutAndFooter() {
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
      {/* Compact About Section */}
      <section id="about" className="py-10 bg-white scroll-mt-16">
        <div className="max-w-[1200px] mx-auto px-6 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="max-w-xl">
            <h2 className="font-serif text-xl font-semibold text-[#171717]">Retro Movies</h2>
            <p className="text-xs sm:text-sm text-[#64748B] leading-relaxed mt-1">
              Movies that you can watch for free. Classic Kannada and Hindi cinema directly linked to free YouTube streams and updated live by viewers across the site.
            </p>
          </div>
          <p className="text-xs font-mono text-[#64748B] whitespace-nowrap">
            Kannada · Hindi · Public YouTube Archive
          </p>
        </div>
      </section>

      {/* Minimal One-Line Footer */}
      <footer className="border-t border-neutral-200 bg-white">
        <div className="max-w-[1200px] mx-auto px-6 py-4 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-[#64748B]">
          <p className="whitespace-nowrap">
            © 2026 Retro Movies — Movies that you can watch for free.
          </p>

          <div className="flex items-center gap-6 whitespace-nowrap">
            <a
              href="https://www.youtube.com/results?search_query=classic+kannada+full+movies"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#171717] transition-colors"
            >
              YouTube
            </a>
            <a
              href="https://www.reddit.com/r/KannadaMovies/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#171717] transition-colors"
            >
              Kannada Forum
            </a>
            <a
              href="https://www.reddit.com/r/bollywood/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#171717] transition-colors"
            >
              Hindi Forum
            </a>
            <a
              href="#top"
              onClick={(e) => {
                e.preventDefault();
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }}
              className="hover:text-[#171717] transition-colors"
            >
              Top
            </a>
          </div>
        </div>
      </footer>

      {/* Back to Top Button */}
      <button
        type="button"
        aria-label="Back to top"
        onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
        className={`fixed bottom-6 right-6 z-30 w-11 h-11 rounded-full bg-[#171717] text-white shadow-lg border border-neutral-700 flex items-center justify-center hover:bg-neutral-800 transition-all duration-200 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#171717] ${
          showTop ? 'opacity-100 translate-y-0 pointer-events-auto' : 'opacity-0 translate-y-3 pointer-events-none'
        }`}
      >
        <ArrowUp className="w-4 h-4" />
      </button>
    </>
  );
}
