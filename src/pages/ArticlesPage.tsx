import { useSearchParams } from 'react-router-dom';
import { ArrowUpRight, Bot, Smartphone } from 'lucide-react';
import ArticleCard from '../components/ArticleCard';
import PageShell from '../components/PageShell';
import Reveal from '../components/Reveal';
import { ARTICLE_FILTERS, articles, matchesFilter, type ArticleFilter } from '../data/articles';
import { usePageMeta } from '../hooks/usePageMeta';
import { useLanguage } from '../i18n';

const LINKEDIN_URL = 'https://www.linkedin.com/in/david-garcia-romero-73925a206/';

const countFor = (filter: ArticleFilter) => articles.filter((article) => matchesFilter(article, filter)).length;

type TabProps = {
  label: string;
  filter: ArticleFilter;
  active: boolean;
  onSelect: (filter: ArticleFilter) => void;
  secondary?: boolean;
};

function FilterTab({ label, filter, active, onSelect, secondary = false }: TabProps) {
  const base = secondary ? 'px-3.5 py-1.5 text-xs' : 'px-4 py-2 text-sm';
  const state = active
    ? secondary
      ? 'border-accent/60 bg-accent/10 text-accent'
      : 'border-accent bg-accent font-semibold text-ink'
    : 'border-line bg-panel text-muted hover:border-white/20 hover:text-white';

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => onSelect(filter)}
      className={`inline-flex items-center gap-2 rounded-full border transition-colors ${base} ${state}`}
    >
      {label}
      <span className={`font-mono text-[10px] ${active && !secondary ? 'text-ink/60' : 'opacity-70'}`}>
        {countFor(filter)}
      </span>
    </button>
  );
}

function EmptyState() {
  const { t } = useLanguage();
  const upcoming = [
    { icon: Smartphone, group: t.articles.groups.mobile, topics: [t.articles.topics.flutter, t.articles.topics.android] },
    { icon: Bot, group: t.articles.groups.ai, topics: [t.articles.aiSubtitle] },
  ];

  return (
    <Reveal>
      <div className="surface relative overflow-hidden rounded-3xl p-8 md:p-12">
        <div className="pointer-events-none absolute -right-20 -top-20 h-64 w-64 rounded-full bg-accent/10 blur-3xl" />
        <h2 className="relative font-display text-2xl font-semibold text-white md:text-3xl">
          {t.articles.emptyTitle}
        </h2>
        <p className="relative mt-4 max-w-xl text-sm leading-relaxed text-muted md:text-base">
          {t.articles.emptyBody}
        </p>

        <div className="relative mt-8 grid gap-3 sm:grid-cols-2">
          {upcoming.map(({ icon: Icon, group, topics }) => (
            <div key={group} className="flex items-center gap-4 rounded-2xl border border-line bg-ink/60 px-5 py-4">
              <Icon size={20} className="text-accent" strokeWidth={1.9} />
              <div>
                <p className="font-mono text-[10px] uppercase tracking-widest text-muted">{group}</p>
                <p className="mt-1 text-sm font-medium text-white">{topics.join(' · ')}</p>
              </div>
            </div>
          ))}
        </div>

        <a
          href={LINKEDIN_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="relative mt-8 inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-accent-soft"
        >
          {t.articles.emptyCta}
          <ArrowUpRight size={15} strokeWidth={2.2} />
        </a>
      </div>
    </Reveal>
  );
}

export default function ArticlesPage() {
  const { t } = useLanguage();
  usePageMeta(t.articles.metaTitle, t.articles.metaDescription);

  const [params, setParams] = useSearchParams();
  const requested = params.get('topic') as ArticleFilter | null;
  const filter: ArticleFilter = requested && ARTICLE_FILTERS.includes(requested) ? requested : 'all';
  const mobileActive = filter === 'mobile' || filter === 'flutter' || filter === 'android';
  const visible = articles.filter((article) => matchesFilter(article, filter));

  const select = (next: ArticleFilter) =>
    setParams(next === 'all' ? {} : { topic: next }, { replace: true, preventScrollReset: true });

  return (
    <PageShell>
      <section className="relative overflow-hidden pb-24 pt-14 md:pb-32 md:pt-20">
        <div className="pointer-events-none absolute left-1/2 top-0 h-72 w-[36rem] -translate-x-1/2 rounded-full bg-accent/[0.06] blur-3xl" />

        <div className="container-page relative">
          <Reveal>
            <p className="eyebrow">{t.articles.eyebrow}</p>
            <h1 className="mt-5 max-w-3xl font-display text-[clamp(2.2rem,5.5vw,3.75rem)] font-semibold leading-[1.08] tracking-tight text-white">
              {t.articles.title}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted">{t.articles.lead}</p>
          </Reveal>

          {articles.length === 0 ? (
            <div className="mt-14">
              <EmptyState />
            </div>
          ) : (
            <>
              <div className="mt-12" role="group" aria-label={t.articles.filterLabel}>
                <div className="flex flex-wrap gap-2">
                  <FilterTab label={t.articles.all} filter="all" active={filter === 'all'} onSelect={select} />
                  <FilterTab
                    label={t.articles.groups.mobile}
                    filter="mobile"
                    active={mobileActive}
                    onSelect={select}
                  />
                  <FilterTab label={t.articles.groups.ai} filter="ai" active={filter === 'ai'} onSelect={select} />
                </div>

                {mobileActive && (
                  <div className="mt-3 flex flex-wrap gap-2 border-l border-line pl-4">
                    <FilterTab
                      secondary
                      label={t.articles.allMobile}
                      filter="mobile"
                      active={filter === 'mobile'}
                      onSelect={select}
                    />
                    <FilterTab
                      secondary
                      label={t.articles.topics.flutter}
                      filter="flutter"
                      active={filter === 'flutter'}
                      onSelect={select}
                    />
                    <FilterTab
                      secondary
                      label={t.articles.topics.android}
                      filter="android"
                      active={filter === 'android'}
                      onSelect={select}
                    />
                  </div>
                )}
              </div>

              {visible.length === 0 ? (
                <p className="surface mt-8 rounded-2xl px-6 py-10 text-center text-sm text-muted">
                  {t.articles.emptyFilter}
                </p>
              ) : (
                <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
                  {visible.map((article, index) => (
                    <Reveal key={article.slug} delay={(index % 3) * 0.06} className="h-full">
                      <ArticleCard article={article} />
                    </Reveal>
                  ))}
                </div>
              )}
            </>
          )}
        </div>
      </section>
    </PageShell>
  );
}
