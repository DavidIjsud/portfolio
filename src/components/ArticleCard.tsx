import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import { TOPICS, type Article } from '../data/articles';
import { formatArticleDate } from '../data/articleCore';
import { useLanguage } from '../i18n';

export function ArticleCover({ article, className }: { article: Article; className: string }) {
  const { t } = useLanguage();
  const [failed, setFailed] = useState(false);

  return (
    <div className={`relative overflow-hidden bg-[#0d0f14] ${className}`}>
      {article.cover && !failed ? (
        <img
          src={article.cover}
          alt=""
          loading="lazy"
          onError={() => setFailed(true)}
          className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.04]"
        />
      ) : (
        <div className="bg-grid flex h-full w-full items-center justify-center">
          <div className="pointer-events-none absolute left-1/2 top-1/2 h-40 w-40 -translate-x-1/2 -translate-y-1/2 rounded-full bg-accent/10 blur-3xl" />
          <span className="relative font-display text-5xl font-bold tracking-tight text-white/[0.08]">
            {t.articles.topics[article.topic]}
          </span>
        </div>
      )}
    </div>
  );
}

export function TopicLabel({ article }: { article: Article }) {
  const { t } = useLanguage();
  const group = TOPICS[article.topic].group;

  return (
    <span className="font-mono text-[10px] uppercase tracking-widest text-accent">
      {group === 'mobile' && <span className="text-muted">{t.articles.groups.mobile} · </span>}
      {t.articles.topics[article.topic]}
    </span>
  );
}

export default function ArticleCard({ article }: { article: Article }) {
  const { language, t } = useLanguage();

  return (
    <article className="surface group relative flex h-full flex-col overflow-hidden rounded-2xl transition duration-500 hover:-translate-y-1 hover:border-accent/40">
      <ArticleCover article={article} className="aspect-[1200/627]" />

      <div className="flex flex-1 flex-col p-5">
        <div className="flex items-center justify-between gap-3">
          <TopicLabel article={article} />
          {article.lang !== language && (
            <span
              title={t.articles.languageNames[article.lang]}
              className="rounded border border-line px-1.5 py-0.5 font-mono text-[10px] uppercase text-muted"
            >
              {article.lang}
            </span>
          )}
        </div>

        <h2 className="mt-3 font-display text-lg font-semibold leading-snug text-white">
          {/* The stretched link makes the whole card clickable. */}
          <Link to={`/articles/${article.slug}`} className="after:absolute after:inset-0">
            {article.title}
          </Link>
        </h2>
        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-muted">{article.summary}</p>

        <div className="mt-auto flex items-center justify-between gap-3 pt-5 font-mono text-[11px] text-muted">
          <span>
            <time dateTime={article.date}>{formatArticleDate(article.date, language)}</time>
            {' · '}
            {article.readingMinutes} {t.articles.minRead}
          </span>
          <ArrowUpRight
            size={16}
            className="shrink-0 text-muted transition-colors group-hover:text-accent"
            aria-hidden
          />
        </div>
      </div>
    </article>
  );
}
