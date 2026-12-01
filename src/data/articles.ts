import { loadArticles, type Article, type Topic, type TopicGroup, TOPICS } from './articleCore';

// Every Markdown file in src/content/articles becomes an article; files starting with "_" are ignored.
const files = import.meta.glob<string>(
  ['../content/articles/*.md', '!../content/articles/_*.md'],
  { query: '?raw', import: 'default', eager: true },
);

const slugFromPath = (path: string) => path.split('/').pop()!.replace(/\.md$/, '');

/** Published articles, newest first. Drafts are only visible in `npm run dev`. */
export const articles: Article[] = loadArticles(
  Object.entries(files).map(([path, raw]) => [slugFromPath(path), raw]),
  import.meta.env.DEV,
);

export function getArticle(slug: string | undefined) {
  return articles.find((article) => article.slug === slug);
}

/** Same topic first, then same group (e.g. Flutter → Android), newest first. */
export function getRelatedArticles(article: Article, limit = 3) {
  const others = articles.filter((other) => other.slug !== article.slug);
  const sameTopic = others.filter((other) => other.topic === article.topic);
  const sameGroup = others.filter(
    (other) => other.topic !== article.topic && TOPICS[other.topic].group === TOPICS[article.topic].group,
  );
  return [...sameTopic, ...sameGroup].slice(0, limit);
}

export type ArticleFilter = 'all' | TopicGroup | Topic;

export const ARTICLE_FILTERS: ArticleFilter[] = ['all', 'mobile', 'ai', 'flutter', 'android'];

export function matchesFilter(article: Article, filter: ArticleFilter) {
  if (filter === 'all') return true;
  if (filter === 'mobile' || filter === 'ai') return TOPICS[article.topic].group === filter;
  return article.topic === filter;
}

export { TOPICS, type Article, type Topic, type TopicGroup };
