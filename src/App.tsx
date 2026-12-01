import { lazy, Suspense, useEffect, useRef } from 'react';
import { BrowserRouter, Route, Routes, useLocation, useNavigationType } from 'react-router-dom';
import { LanguageProvider } from './i18n';
import { useAnalytics } from './hooks/useAnalytics';
import HomePage from './pages/HomePage';
import StripeSuccessPage from './pages/StripeSuccessPage';

// Article pages carry the Markdown renderer and syntax highlighting, so they load on demand.
const ArticlesPage = lazy(() => import('./pages/ArticlesPage'));
const ArticlePage = lazy(() => import('./pages/ArticlePage'));

function AnalyticsTracker() {
  useAnalytics();
  return null;
}

/** Scrolls to #section after route changes (e.g. /articles -> /#work) and to the top on new pages. */
function ScrollManager() {
  const { pathname, hash } = useLocation();
  const navigationType = useNavigationType();
  const previousPath = useRef<string | null>(null);

  useEffect(() => {
    const pathChanged = previousPath.current !== null && previousPath.current !== pathname;
    previousPath.current = pathname;

    if (hash) {
      let attempts = 0;
      let frame = 0;
      const scrollToTarget = () => {
        const target = document.getElementById(decodeURIComponent(hash.slice(1)));
        if (target) target.scrollIntoView();
        else if (attempts++ < 30) frame = requestAnimationFrame(scrollToTarget);
      };
      frame = requestAnimationFrame(scrollToTarget);
      return () => cancelAnimationFrame(frame);
    }

    if (pathChanged && navigationType !== 'POP') {
      window.scrollTo({ top: 0, behavior: 'instant' });
    }
  }, [pathname, hash, navigationType]);

  return null;
}

export default function App() {
  return (
    <LanguageProvider>
      <BrowserRouter>
        <AnalyticsTracker />
        <ScrollManager />
        <Suspense fallback={<div className="min-h-screen bg-ink" />}>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/articles" element={<ArticlesPage />} />
            <Route path="/articles/:slug" element={<ArticlePage />} />
            <Route path="/stripe-successfull" element={<StripeSuccessPage />} />
            <Route path="/stripe-success" element={<StripeSuccessPage />} />
            <Route path="/success" element={<StripeSuccessPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </LanguageProvider>
  );
}
