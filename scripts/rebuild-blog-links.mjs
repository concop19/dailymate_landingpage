import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { ROOT_DIR, getVietnamDateISO } from './lib/env.mjs';
import { CATEGORIES, CONDITION_PILLARS, SITE_URL } from './lib/categories.mjs';
import { renderBlogPostHtml, renderPillarRelatedBlockHtml, renderPostCardHtml } from './lib/template.mjs';

const BLOG_POSTS_PATH = path.join(ROOT_DIR, 'data', 'blog-posts.json');
const SITEMAP_PATH = path.join(ROOT_DIR, 'sitemap.xml');

const CORE_SITEMAP_PAGES = [
  { loc: `${SITE_URL}/`, changefreq: 'weekly', priority: '1.0' },
  { loc: `${SITE_URL}/blog`, changefreq: 'daily', priority: '0.95' },
  { loc: `${SITE_URL}/benh-gout`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/benh-than`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/duong-huyet`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/cao-huyet-ap`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/tim-mach`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/da-day`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/gan-nhiem-mo`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/bua-an`, changefreq: 'weekly', priority: '0.9' },
  { loc: `${SITE_URL}/tinh-bmi-calo`, changefreq: 'monthly', priority: '0.85' },
  { loc: `${SITE_URL}/app`, changefreq: 'monthly', priority: '0.85' },
  { loc: `${SITE_URL}/privacy`, changefreq: 'yearly', priority: '0.5' },
];

export function loadBlogPosts() {
  if (!fs.existsSync(BLOG_POSTS_PATH)) return [];
  const raw = JSON.parse(fs.readFileSync(BLOG_POSTS_PATH, 'utf8'));
  const list = Array.isArray(raw) ? raw : [];
  return list.sort((a, b) => String(b.publishedAt || '').localeCompare(String(a.publishedAt || '')));
}

function replaceMarkerBlock(filePath, startMarker, endMarker, replacement) {
  if (!fs.existsSync(filePath)) return false;
  const content = fs.readFileSync(filePath, 'utf8');
  const startIdx = content.indexOf(startMarker);
  const endIdx = content.indexOf(endMarker);
  if (startIdx === -1 || endIdx === -1 || endIdx < startIdx) return false;

  const updated =
    content.slice(0, startIdx + startMarker.length) +
    '\n' +
    replacement +
    '\n      ' +
    content.slice(endIdx);

  if (updated !== content) {
    fs.writeFileSync(filePath, updated, 'utf8');
    return true;
  }
  return false;
}

function pickPostsForPage(posts, matcher, limit = 3) {
  const matched = posts.filter(matcher);
  if (matched.length >= limit) return matched.slice(0, limit);
  const seen = new Set(matched.map((p) => p.slug));
  const fallback = posts.filter((p) => !seen.has(p.slug));
  return [...matched, ...fallback].slice(0, limit);
}

export function rebuildSitemap(posts) {
  const today = getVietnamDateISO();
  const latestPostDate = posts[0]?.publishedAt || today;

  const coreEntries = CORE_SITEMAP_PAGES.map((page) => {
    const lastmod = page.loc === `${SITE_URL}/blog` || page.loc === `${SITE_URL}/` ? latestPostDate : '2026-12-09';
    return `  <url>
    <loc>${page.loc}</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>${page.changefreq}</changefreq>
    <priority>${page.priority}</priority>
  </url>`;
  });

  const postEntries = posts.map(
    (p) => `  <url>
    <loc>${SITE_URL}/blog/${p.slug}</loc>
    <lastmod>${p.publishedAt || today}</lastmod>
    <changefreq>monthly</changefreq>
    <priority>0.8</priority>
  </url>`
  );

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${[...coreEntries, ...postEntries].join('\n')}
</urlset>
`;

  fs.writeFileSync(SITEMAP_PATH, xml, 'utf8');
}

export function rebuildBlogHub(posts) {
  const hubPath = path.join(ROOT_DIR, 'blog.html');
  if (!fs.existsSync(hubPath)) return;

  const cardsHtml =
    posts.length > 0
      ? posts.map((p) => renderPostCardHtml(p)).join('\n        ')
      : `<div class="blog-auto-empty parchment-card" style="grid-column:1/-1;text-align:center;padding:36px 24px;">
          <h3>🐾 Mèo Cam đang chuẩn bị bài viết đầu tiên!</h3>
          <p>Mỗi sáng lúc 7:00, Bếp Mèo sẽ lên 1 bài mới về thực đơn hôm nay ăn gì, mẹo đổi vị ngon miệng và dinh dưỡng theo thể trạng.</p>
        </div>`;

  replaceMarkerBlock(hubPath, '<!-- AUTO_BLOG_HUB_START -->', '<!-- AUTO_BLOG_HUB_END -->', cardsHtml);

  const countBadge = `${posts.length} bài viết`;
  replaceMarkerBlock(hubPath, '<!-- AUTO_BLOG_COUNT_START -->', '<!-- AUTO_BLOG_COUNT_END -->', countBadge);
}

export function rebuildPillarLinks(posts) {
  const targets = [
    {
      file: 'index.html',
      matcher: () => true,
      title: 'Bài viết mới nhất từ Cẩm nang Bếp Mèo',
      subtitle: 'Gợi ý hôm nay ăn gì, mẹo nấu ngon đỡ ngán và dinh dưỡng lành mạnh được cập nhật đều đặn mỗi ngày.',
      href: '/blog',
    },
    {
      file: 'bua-an.html',
      matcher: (p) => p.category === 'what_to_eat' || p.category === 'appetite_mood',
      title: 'Gợi ý hôm nay ăn gì & đổi vị cơm nhà',
      subtitle: 'Các bài viết mới giúp bạn thoát cảnh bí món, nấu nhanh gọn và ăn ngon miệng hơn mỗi ngày.',
      href: '/blog?cat=what_to_eat',
    },
    {
      file: 'tinh-bmi-calo.html',
      matcher: (p) => p.category === 'nutrition_fit' || p.condition === 'fatty_liver',
      title: 'Bài viết về Calo, Giữ dáng & Cơm nhà cân đối',
      subtitle: 'Áp dụng ngay con số TDEE của bạn vào thực đơn cơm Việt dễ nấu, không cần ăn kiêng kham khổ.',
      href: '/blog?cat=nutrition_fit',
    },
  ];

  for (const cond of Object.values(CONDITION_PILLARS)) {
    targets.push({
      file: cond.pageFile,
      matcher: (p) => p.condition === cond.id || p.category === 'health_condition',
      title: `Bài viết mới dành cho người ${cond.label}`,
      subtitle: `Giải đáp thắc mắc ăn gì – kiêng gì cụ thể cho ${cond.label} dựa trên thực phẩm quen thuộc ở chợ Việt.`,
      href: '/blog?cat=health_condition',
    });
  }

  let updatedFiles = 0;
  for (const target of targets) {
    const filePath = path.join(ROOT_DIR, target.file);
    const chosen = pickPostsForPage(posts, target.matcher, 3);
    const html = renderPillarRelatedBlockHtml(chosen, {
      title: target.title,
      subtitle: target.subtitle,
      categoryHref: target.href,
    });
    if (replaceMarkerBlock(filePath, '<!-- AUTO_BLOG_LINKS_START -->', '<!-- AUTO_BLOG_LINKS_END -->', html)) {
      updatedFiles++;
    }
  }
  return updatedFiles;
}

export function rebuildAllBlogLinks() {
  const posts = loadBlogPosts();
  rebuildBlogHub(posts);
  const updatedPillars = rebuildPillarLinks(posts);
  rebuildSitemap(posts);
  console.log(`[SEO Rebuild] Đã đồng bộ ${posts.length} bài viết vào blog.html, ${updatedPillars} trang trụ cột và sitemap.xml.`);
  return { totalPosts: posts.length, updatedPillars };
}

// Chạy trực tiếp bằng CLI: node scripts/rebuild-blog-links.mjs
const isDirectRun = process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href;
if (isDirectRun) {
  rebuildAllBlogLinks();
}
