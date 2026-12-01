import { useEffect } from 'react';

// Must match the defaults in index.html (used by the home page).
const DEFAULT_TITLE = 'David Garcia | Android / Kotlin & Flutter Engineer';
const DEFAULT_DESCRIPTION =
  'Portfolio of David Garcia Romero, Android/Kotlin and Flutter engineer with 9 years building mobile products used by millions.';

/** Sets the tab title and meta description while a page is mounted (crawlers get them from the prerendered HTML). */
export function usePageMeta(title: string, description: string) {
  useEffect(() => {
    const meta = document.querySelector<HTMLMetaElement>('meta[name="description"]');
    document.title = title;
    meta?.setAttribute('content', description);

    return () => {
      document.title = DEFAULT_TITLE;
      meta?.setAttribute('content', DEFAULT_DESCRIPTION);
    };
  }, [title, description]);
}
