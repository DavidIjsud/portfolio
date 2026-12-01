import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useLanguage } from '../i18n';
import Header from './Header';

/** Layout for pages outside the home page: header, content, slim footer. */
export default function PageShell({ children }: { children: ReactNode }) {
  const { t } = useLanguage();

  return (
    <div className="flex min-h-screen flex-col bg-ink">
      <Header />
      <main className="flex-1 pt-20">{children}</main>
      <footer className="border-t border-line py-8">
        <div className="container-page flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-mono text-[11px] text-muted">{t.contact.footer}</p>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 font-mono text-[11px] text-muted transition-colors hover:text-accent"
          >
            <ArrowLeft size={13} />
            {t.articles.portfolio}
          </Link>
        </div>
      </footer>
    </div>
  );
}
