import { useMemo } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import 'highlight.js/styles/github-dark.css';
import ArticleCard, { TopicLabel } from '../components/ArticleCard';
import PageShell from '../components/PageShell';
import { formatArticleDate, renderMarkdown } from '../data/articleCore';
import { getArticle, getRelatedArticles } from '../data/articles';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLanguage } from '../i18n';

function BackLink() {
  const { t } = useLanguage();
  return (
    <Link
      to="/articles"
      className="inline-flex items-center gap-2 font-mono text-xs text-muted transition-colors hover:text-accent"
    >
      <ArrowLeft size={14} />
      {t.articles.back}
    </Link>
  );
}

export default function ArticlePage() {
  const { slug } = useParams();
  const { language, t } = useLanguage();
  const article = getArticle(slug);
  const html = useMemo(() => (article ? renderMarkdown(article.body) : ''), [article]);

  usePageMeta(
    article ? `${article.title} | David Garcia` : t.articles.notFoundTitle,
    article?.summary ?? t.articles.notFoundBody,
  );

  if (!article) {
    return (
      <PageShell>
        <div className="container-page flex flex-col items-start py-24 md:py-32">
          <BackLink />
          <h1 className="mt-8 font-display text-3xl font-semibold text-white md:text-4xl">
            {t.articles.notFoundTitle}
          </h1>
          <p className="mt-4 text-muted">{t.articles.notFoundBody}</p>
        </div>
      </PageShell>
    );
  }

  const related = getRelatedArticles(article);

  return (
    <PageShell>
      <article className="container-page max-w-3xl pb-20 pt-12 md:pt-16">
        <BackLink />

        <div className="mt-10">
          <TopicLabel article={article} />
        </div>
        <h1 className="mt-4 font-display text-[clamp(2rem,5vw,3.25rem)] font-semibold leading-[1.1] tracking-tight text-white">
          {article.title}
        </h1>
        <p className="mt-5 text-lg leading-relaxed text-muted">{article.summary}</p>

        <div className="mt-6 flex flex-wrap items-center gap-x-3 gap-y-2 border-b border-line pb-8 font-mono text-xs text-muted">
          <time dateTime={article.date}>{formatArticleDate(article.date, language)}</time>
          <span aria-hidden>·</span>
          <span>
            {article.readingMinutes} {t.articles.minRead}
          </span>
          {article.lang !== language && (
            <>
              <span aria-hidden>·</span>
              <span>{t.articles.languageNames[article.lang]}</span>
            </>
          )}
          {article.tags.length > 0 && (
            <span className="flex flex-wrap gap-1.5 sm:ml-auto">
              {article.tags.map((tag) => (
                <span key={tag} className="rounded-md border border-line bg-panel px-2 py-1 text-[10px]">
                  {tag}
                </span>
              ))}
            </span>
          )}
        </div>

        {article.cover && (
          <img
            src={article.cover}
            alt=""
            className="mt-10 aspect-[1200/627] w-full rounded-2xl border border-line object-cover"
          />
        )}

        <div
          lang={article.lang}
          className="article-body prose prose-invert mt-10 max-w-none md:prose-lg prose-headings:font-display prose-headings:tracking-tight prose-a:underline-offset-4"
          dangerouslySetInnerHTML={{ __html: html }}
        />
      </article>

      <section className="border-t border-line py-16 md:py-20">
        <div className="container-page">
          <div className="surface relative flex flex-col items-start justify-between gap-6 overflow-hidden rounded-3xl p-8 md:flex-row md:items-center md:p-10">
            <div className="pointer-events-none absolute -left-16 -top-16 h-56 w-56 rounded-full bg-accent/10 blur-3xl" />
            <div className="relative">
              <h2 className="font-display text-2xl font-semibold text-white">{t.articles.ctaTitle}</h2>
              <p className="mt-2 text-sm text-muted">{t.articles.ctaBody}</p>
            </div>
            <Link
              to="/#contact"
              className="relative inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft"
            >
              {t.articles.ctaButton}
              <ArrowUpRight size={15} strokeWidth={2.2} />
            </Link>
          </div>

          {related.length > 0 && (
            <>
              <p className="eyebrow mt-16">{t.articles.related}</p>
              <div className="mt-6 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                {related.map((other) => (
                  <ArticleCard key={other.slug} article={other} />
                ))}
              </div>
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
