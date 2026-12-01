// Build-time prerender for articles.
// The site is an SPA, so every URL normally serves the same index.html (and the same link preview).
// This plugin writes a real HTML file for /articles and for each article, with its own <title>,
// description, Open Graph tags and the article text, plus sitemap.xml. Netlify serves these files
// before the "/* /index.html 200" rewrite in public/_redirects.
import fs from 'node:fs';
import path from 'node:path';
import type { Plugin } from 'vite';
import { escapeHtml, loadArticles, renderMarkdown, type Article } from './src/data/articleCore';

type Options = {
  siteUrl: string;
  contentDir: string;
};

type PageMeta = {
  title: string;
  description: string;
  url: string;
  type: 'website' | 'article';
  image: string;
  imageSize?: { width: number; height: number };
  publishedTime?: string;
  tags?: string[];
  locale?: string;
  body: string;
};

const SEO_TAGS = [
  /<title>[\s\S]*?<\/title>\s*/g,
  /<meta\s+name="description"[\s\S]*?\/>\s*/g,
  /<meta\s+property="(?:og|article):[^"]*"[\s\S]*?\/>\s*/g,
  /<meta\s+name="twitter:[^"]*"[\s\S]*?\/>\s*/g,
  /<link\s+rel="canonical"[^>]*>\s*/g,
];

function renderPage(template: string, meta: PageMeta) {
  const attr = escapeHtml;
  const tags = [
    `<title>${attr(meta.title)}</title>`,
    `<meta name="description" content="${attr(meta.description)}" />`,
    `<link rel="canonical" href="${attr(meta.url)}" />`,
    `<meta property="og:type" content="${meta.type}" />`,
    `<meta property="og:site_name" content="David Garcia Romero" />`,
    `<meta property="og:title" content="${attr(meta.title)}" />`,
    `<meta property="og:description" content="${attr(meta.description)}" />`,
    `<meta property="og:url" content="${attr(meta.url)}" />`,
    `<meta property="og:image" content="${attr(meta.image)}" />`,
    ...(meta.imageSize
      ? [
          `<meta property="og:image:width" content="${meta.imageSize.width}" />`,
          `<meta property="og:image:height" content="${meta.imageSize.height}" />`,
        ]
      : []),
    ...(meta.locale ? [`<meta property="og:locale" content="${meta.locale}" />`] : []),
    ...(meta.publishedTime
      ? [`<meta property="article:published_time" content="${meta.publishedTime}" />`]
      : []),
    ...(meta.tags ?? []).map((tag) => `<meta property="article:tag" content="${attr(tag)}" />`),
    `<meta name="twitter:card" content="summary_large_image" />`,
    `<meta name="twitter:title" content="${attr(meta.title)}" />`,
    `<meta name="twitter:description" content="${attr(meta.description)}" />`,
    `<meta name="twitter:image" content="${attr(meta.image)}" />`,
  ];

  let html = template;
  for (const pattern of SEO_TAGS) html = html.replace(pattern, '');
  html = html.replace('</head>', `    ${tags.join('\n    ')}\n  </head>`);
  // Content for crawlers and first paint; React replaces it when the app mounts.
  return html.replace('<div id="root"></div>', `<div id="root">${meta.body}</div>`);
}

function articleBody(article: Article) {
  return `<main class="min-h-screen bg-ink pt-32"><article class="container-page max-w-3xl pb-24">
<p class="eyebrow">${escapeHtml(article.topic)}</p>
<h1 class="mt-5 font-display text-4xl font-semibold text-white">${escapeHtml(article.title)}</h1>
<p class="mt-5 text-lg text-muted">${escapeHtml(article.summary)}</p>
<div class="article-body prose prose-invert mt-10 max-w-none">${renderMarkdown(article.body)}</div>
</article></main>`;
}

function listBody(articles: Article[], siteUrl: string) {
  const items = articles
    .map(
      (article) =>
        `<li><a href="${siteUrl}/articles/${article.slug}">${escapeHtml(article.title)}</a> <span>${escapeHtml(article.summary)}</span></li>`,
    )
    .join('');
  return `<main class="min-h-screen bg-ink pt-32"><div class="container-page">
<h1 class="font-display text-4xl font-semibold text-white">Articles on Flutter, Android and AI</h1>
<ul>${items}</ul></div></main>`;
}

function sitemap(siteUrl: string, articles: Article[]) {
  const urls = [
    { loc: `${siteUrl}/` },
    { loc: `${siteUrl}/articles`, lastmod: articles[0]?.date },
    ...articles.map((article) => ({ loc: `${siteUrl}/articles/${article.slug}`, lastmod: article.date })),
  ];
  const entries = urls
    .map(({ loc, lastmod }) => `  <url><loc>${loc}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
    .join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${entries}\n</urlset>\n`;
}

export function articlesPlugin({ siteUrl, contentDir }: Options): Plugin {
  const absolute = (url: string) => (/^https?:\/\//.test(url) ? url : `${siteUrl}${url}`);

  return {
    name: 'articles-prerender',
    apply: 'build',
    writeBundle(outputOptions) {
      const outDir = outputOptions.dir ?? path.resolve('dist');
      const indexPath = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexPath)) {
        this.warn('dist/index.html not found; skipping article prerender');
        return;
      }
      const write = (fileName: string, source: string) => {
        const target = path.join(outDir, fileName);
        fs.mkdirSync(path.dirname(target), { recursive: true });
        fs.writeFileSync(target, source);
      };
      // Write both /route.html and /route/index.html so the page is served with and without a
      // trailing slash (Netlify and `vite preview` resolve these differently).
      const writePage = (route: string, html: string) => {
        write(`${route}.html`, html);
        write(`${route}/index.html`, html);
      };
      const template = fs.readFileSync(indexPath, 'utf8');
      const defaultImage =
        template.match(/property="og:image"\s+content="([^"]+)"/)?.[1] ?? `${siteUrl}/og-image.png`;

      const dir = path.resolve(contentDir);
      const files = fs
        .readdirSync(dir)
        .filter((file) => file.endsWith('.md') && !file.startsWith('_'))
        .map((file): [string, string] => [file.slice(0, -3), fs.readFileSync(path.join(dir, file), 'utf8')]);
      const articles = loadArticles(files, false);

      writePage(
        'articles',
        renderPage(template, {
          title: 'Articles | David Garcia: Flutter, Android & AI',
          description:
            'Articles by David Garcia Romero on Flutter, native Android and AI for mobile apps, from building real products.',
          url: `${siteUrl}/articles`,
          type: 'website',
          image: defaultImage,
          imageSize: { width: 1200, height: 627 },
          body: listBody(articles, siteUrl),
        }),
      );

      for (const article of articles) {
        writePage(
          `articles/${article.slug}`,
          renderPage(template, {
            title: `${article.title} | David Garcia`,
            description: article.summary,
            url: `${siteUrl}/articles/${article.slug}`,
            type: 'article',
            image: article.cover ? absolute(article.cover) : defaultImage,
            imageSize: article.cover ? undefined : { width: 1200, height: 627 },
            publishedTime: article.date,
            tags: article.tags,
            locale: article.lang === 'es' ? 'es_ES' : 'en_US',
            body: articleBody(article),
          }),
        );
      }

      write('sitemap.xml', sitemap(siteUrl, articles));
      this.info?.(`prerendered /articles and ${articles.length} article page(s)`);
    },
  };
}
