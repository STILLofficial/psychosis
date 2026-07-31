import { useEffect } from 'react';

const SAFETY_MS = 2500;

export function useReveal(deps: unknown[] = []) {
  useEffect(() => {
    const root = document.documentElement;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const supported = typeof IntersectionObserver !== 'undefined';

    const showAll = () => {
      root.classList.remove('reveal-ready');
      document.querySelectorAll('.reveal').forEach((n) => n.classList.add('in'));
    };

    if (reduced || !supported) {
      showAll();
      return;
    }

    root.classList.add('reveal-ready');

    const nodes = Array.from(document.querySelectorAll<HTMLElement>('.reveal:not(.in)'));
    if (!nodes.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((e) => {
          if (e.isIntersecting) {
            e.target.classList.add('in');
            io.unobserve(e.target);
          }
        });
      },
      { rootMargin: '-6% 0px -4% 0px' },
    );

    nodes.forEach((n) => io.observe(n));

    const safety = window.setTimeout(() => {
      const stuck = document.querySelectorAll<HTMLElement>('.reveal:not(.in)');
      stuck.forEach((n) => {
        if (n.getBoundingClientRect().top < window.innerHeight * 1.5) n.classList.add('in');
      });
    }, SAFETY_MS);

    return () => {
      io.disconnect();
      window.clearTimeout(safety);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
}
