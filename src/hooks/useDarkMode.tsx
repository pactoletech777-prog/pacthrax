import { useEffect } from 'react';

export function useDarkMode() {
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: light)');

    const apply = (light: boolean) => {
      document.documentElement.classList.toggle('light', light);
    };

    apply(mq.matches);

    const handler = (e: MediaQueryListEvent) => apply(e.matches);
    mq.addEventListener('change', handler);
    return () => mq.removeEventListener('change', handler);
  }, []);
}
