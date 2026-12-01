// Shared by the app (src/data/articles.ts) and the build plugin (vite-plugin-articles.ts).
// Keep this file free of browser-only and Vite-only APIs.
import { Marked, type Tokens } from 'marked';
import { markedHighlight } from 'marked-highlight';
import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import dart from 'highlight.js/lib/languages/dart';
import gradle from 'highlight.js/lib/languages/gradle';
import javascript from 'highlight.js/lib/languages/javascript';
import json from 'highlight.js/lib/languages/json';
import kotlin from 'highlight.js/lib/languages/kotlin';
import plaintext from 'highlight.js/lib/languages/plaintext';
import python from 'highlight.js/lib/languages/python';
import swift from 'highlight.js/lib/languages/swift';
import typescript from 'highlight.js/lib/languages/typescript';
import xml from 'highlight.js/lib/languages/xml';
import yaml from 'highlight.js/lib/languages/yaml';

export const TOPICS = {
  flutter: { group: 'mobile' },
  android: { group: 'mobile' },
  ai: { group: 'ai' },
} as const;

export type Topic = keyof typeof TOPICS;
export type TopicGroup = (typeof TOPICS)[Topic]['group'];
export type ArticleLang = 'en' | 'es';

export type Article = {
  slug: string;
  title: string;
  summary: string;
  /** ISO date, YYYY-MM-DD */
  date: string;
  topic: Topic;
  tags: string[];
  lang: ArticleLang;
  cover?: string;
  draft: boolean;
  readingMinutes: number;
  /** Markdown body without the frontmatter */
  body: string;
};

/* ---------- Frontmatter ---------- */

type FrontmatterValue = string | boolean | string[];

function unquote(value: string) {
  const v = value.trim();
  if ((v.startsWith('"') && v.endsWith('"')) || (v.startsWith("'") && v.endsWith("'"))) {
    return v.slice(1, -1);
  }
  return v;
}

function parseValue(raw: string): FrontmatterValue {
  let v = raw.trim();
  // Strip trailing "# comment" on unquoted values.
  if (!v.startsWith('"') && !v.startsWith("'")) {
    v = v.replace(/\s+#.*$/, '').trim();
  }
  if (v === 'true') return true;
  if (v === 'false') return false;
  if (v.startsWith('[') && v.endsWith(']')) {
    return v
      .slice(1, -1)
      .split(',')
      .map((item) => unquote(item))
      .filter(Boolean);
  }
  return unquote(v);
}

function splitFrontmatter(raw: string) {
  const match = raw.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) return null;
  const data: Record<string, FrontmatterValue> = {};
  for (const line of match[1].split(/\r?\n/)) {
    if (!line.trim() || line.trim().startsWith('#')) continue;
    const pair = line.match(/^([A-Za-z_][\w-]*)\s*:\s*(.*)$/);
    if (pair) data[pair[1]] = parseValue(pair[2]);
  }
  return { data, body: match[2] };
}

export function readingMinutes(markdown: string) {
  const words = markdown.split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(words / 200));
}

export function parseArticle(slug: string, raw: string): Article {
  const fail = (reason: string): never => {
    throw new Error(`[articles] ${slug}.md: ${reason}`);
  };
  const parsed = splitFrontmatter(raw);
  if (!parsed) return fail('missing frontmatter block (--- ... ---) at the top of the file');
  const { data, body } = parsed;

  const text = (key: string) => {
    const value = data[key];
    if (typeof value !== 'string' || !value) return fail(`"${key}" is required`);
    return value;
  };

  const date = text('date');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) fail(`"date" must look like 2026-12-05, got "${date}"`);

  const topic = text('topic');
  if (!(topic in TOPICS)) fail(`"topic" must be one of ${Object.keys(TOPICS).join(', ')}, got "${topic}"`);

  const lang = data.lang ?? 'en';
  if (lang !== 'en' && lang !== 'es') fail(`"lang" must be en or es, got "${String(lang)}"`);

  const tags = data.tags ?? [];
  if (!Array.isArray(tags)) fail('"tags" must be a list like [Riverpod, Architecture]');

  const cover = data.cover;
  if (cover !== undefined && typeof cover !== 'string') fail('"cover" must be a path or URL');

  return {
    slug,
    title: text('title'),
    summary: text('summary'),
    date,
    topic: topic as Topic,
    tags: tags as string[],
    lang: lang as ArticleLang,
    cover: typeof cover === 'string' && cover ? cover : undefined,
    draft: data.draft === true,
    readingMinutes: readingMinutes(body),
    body: body.trim(),
  };
}

/** Parses, drops drafts (unless asked), and sorts newest first. */
export function loadArticles(files: [slug: string, raw: string][], includeDrafts: boolean) {
  return files
    .map(([slug, raw]) => parseArticle(slug, raw))
    .filter((article) => includeDrafts || !article.draft)
    .sort((a, b) => b.date.localeCompare(a.date) || a.title.localeCompare(b.title));
}

export function formatArticleDate(date: string, locale: string) {
  return new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeZone: 'UTC' }).format(
    new Date(`${date}T00:00:00Z`),
  );
}

/* ---------- Markdown ---------- */

const languages = { bash, dart, gradle, javascript, json, kotlin, plaintext, python, swift, typescript, xml, yaml };
for (const [name, language] of Object.entries(languages)) hljs.registerLanguage(name, language);
hljs.registerAliases(['sh', 'shell', 'zsh'], { languageName: 'bash' });
hljs.registerAliases(['kt', 'kts'], { languageName: 'kotlin' });
hljs.registerAliases(['ts', 'tsx'], { languageName: 'typescript' });
hljs.registerAliases(['js', 'jsx'], { languageName: 'javascript' });
hljs.registerAliases(['py'], { languageName: 'python' });
hljs.registerAliases(['yml'], { languageName: 'yaml' });
hljs.registerAliases(['html', 'svg'], { languageName: 'xml' });
hljs.registerAliases(['text', 'txt'], { languageName: 'plaintext' });

export function escapeHtml(value: string) {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function slugify(text: string) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/<[^>]*>/g, '')
    .replace(/&[a-z#0-9]+;/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

const markdown = new Marked(
  markedHighlight({
    emptyLangClass: 'hljs',
    langPrefix: 'hljs language-',
    highlight(code, lang) {
      const language = hljs.getLanguage(lang) ? lang : 'plaintext';
      return hljs.highlight(code, { language }).value;
    },
  }),
  {
    gfm: true,
    renderer: {
      heading({ tokens, depth }: Tokens.Heading) {
        const html = this.parser.parseInline(tokens);
        const id = slugify(html);
        return `<h${depth}${id ? ` id="${id}"` : ''}>${html}</h${depth}>\n`;
      },
      link({ href, title, tokens }: Tokens.Link) {
        const html = this.parser.parseInline(tokens);
        const external = /^https?:\/\//.test(href);
        const titleAttr = title ? ` title="${escapeHtml(title)}"` : '';
        const target = external ? ' target="_blank" rel="noopener noreferrer"' : '';
        return `<a href="${escapeHtml(href)}"${titleAttr}${target}>${html}</a>`;
      },
    },
  },
);

export function renderMarkdown(body: string) {
  return markdown.parse(body, { async: false });
}
