import { CATEGORIES, CONDITION_PILLARS, SITE_URL } from './categories.mjs';

export function escapeHtml(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeJsonLd(obj) {
  return JSON.stringify(obj, null, 2).replace(/</g, '\\u003c');
}

export function formatDateVi(isoDate) {
  if (!isoDate) return '';
  const [y, m, d] = String(isoDate).split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

export function buildAppUtmUrl(categoryId, slug, slot = 'mid') {
  const params = new URLSearchParams({
    utm_source: 'seo',
    utm_medium: 'blog',
    utm_campaign: categoryId || 'general',
    utm_content: slug || 'article',
    utm_term: slot,
  });
  return `/app?${params.toString()}`;
}

export function renderPostCardHtml(post, { compact = false } = {}) {
  const cat = CATEGORIES[post.category] || CATEGORIES.what_to_eat;
  const cond = post.condition ? CONDITION_PILLARS[post.condition] : null;
  const badgeText = cond ? `${cat.emoji} ${cond.label}` : `${cat.emoji} ${cat.shortLabel}`;
  const dateLabel = formatDateVi(post.publishedAt);
  const readTime = post.readTimeMin ? `${post.readTimeMin} phút đọc` : '4 phút đọc';

  return `
          <article class="blog-card parchment-card${compact ? ' blog-card-compact' : ''}" data-blog-category="${escapeHtml(post.category)}" data-blog-condition="${escapeHtml(post.condition || '')}" data-blog-search="${escapeHtml(`${post.title} ${post.excerpt} ${post.keyword || ''}`.toLowerCase())}">
            <a href="/blog/${escapeHtml(post.slug)}" class="blog-card-media">
              <img src="${escapeHtml(post.coverImage || cat.coverImage)}" alt="${escapeHtml(post.coverAlt || post.title)}" loading="lazy" width="480" height="270" />
              <span class="blog-card-badge">${escapeHtml(badgeText)}</span>
            </a>
            <div class="blog-card-body">
              <div class="blog-card-meta">
                <span>📅 ${escapeHtml(dateLabel)}</span>
                <span>·</span>
                <span>⏱ ${escapeHtml(readTime)}</span>
              </div>
              <h3 class="blog-card-title">
                <a href="/blog/${escapeHtml(post.slug)}">${escapeHtml(post.title)}</a>
              </h3>
              <p class="blog-card-excerpt">${escapeHtml(post.excerpt || post.metaDescription || '')}</p>
              <a href="/blog/${escapeHtml(post.slug)}" class="blog-card-link">Đọc chi tiết →</a>
            </div>
          </article>`.trim();
}

export function renderPillarRelatedBlockHtml(posts, { title, subtitle, categoryHref = '/blog' }) {
  if (!posts || posts.length === 0) {
    return `
      <div class="blog-auto-empty">
        <p>Mèo Cam đang cập nhật thêm bài viết mới cho chuyên mục này mỗi sáng. Ghé <a href="${escapeHtml(categoryHref)}" class="inline-text-link">Cẩm nang Bếp Mèo</a> để xem toàn bộ bài viết nhé!</p>
      </div>`.trim();
  }

  return `
      <div class="blog-auto-head">
        <div>
          <span class="wood-chip">🐾 Bài viết mới từ Bếp Mèo</span>
          <h2 class="section-title" style="margin-top:10px;">${escapeHtml(title)}</h2>
          <p class="section-desc">${escapeHtml(subtitle)}</p>
        </div>
        <a href="${escapeHtml(categoryHref)}" class="btn btn-cloud btn-sm">Xem tất cả bài viết →</a>
      </div>
      <div class="blog-grid blog-grid-3">
        ${posts.map((p) => renderPostCardHtml(p, { compact: true })).join('\n        ')}
      </div>`.trim();
}

export function renderBlogPostHtml({ post, meta, relatedPosts = [] }) {
  const { category, condition, pillarUrl, pillarTitle, coverImage, coverAlt, isYmyl, sourceCitation } = meta;
  const canonicalUrl = `${SITE_URL}/blog/${post.slug}`;
  const fullCoverUrl = `${SITE_URL}${coverImage.startsWith('/') ? coverImage : `/${coverImage}`}`;
  const midCtaUrl = buildAppUtmUrl(post.category, post.slug, 'mid');
  const endCtaUrl = buildAppUtmUrl(post.category, post.slug, 'bottom');

  const articleJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: post.h1 || post.title,
    description: post.metaDescription,
    image: [fullCoverUrl],
    datePublished: post.publishedAt,
    dateModified: post.publishedAt,
    inLanguage: 'vi-VN',
    mainEntityOfPage: {
      '@type': 'WebPage',
      '@id': canonicalUrl,
    },
    author: {
      '@type': 'Organization',
      name: 'Nấu Ăn Cùng Mèo · Daily Mate',
      url: SITE_URL,
    },
    publisher: {
      '@type': 'Organization',
      name: 'Nấu Ăn Cùng Mèo',
      logo: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/assets/images/logo-cat.png`,
      },
    },
  };

  const breadcrumbJsonLd = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Trang chủ', item: `${SITE_URL}/` },
      { '@type': 'ListItem', position: 2, name: 'Cẩm nang Bếp Mèo', item: `${SITE_URL}/blog` },
      { '@type': 'ListItem', position: 3, name: post.h1 || post.title, item: canonicalUrl },
    ],
  };

  const faqJsonLd =
    Array.isArray(post.faq) && post.faq.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: post.faq.map((f) => ({
            '@type': 'Question',
            name: f.question,
            acceptedAnswer: {
              '@type': 'Answer',
              text: f.answer,
            },
          })),
        }
      : null;

  const sections = Array.isArray(post.sections) ? post.sections : [];
  const mealIdeas = Array.isArray(post.mealIdeas) ? post.mealIdeas : [];
  const midInsertAfterIndex = Math.min(1, Math.max(0, sections.length - 1));

  const tocHtml = sections
    .map(
      (sec, idx) =>
        `<li><a href="#muc-${idx + 1}">${escapeHtml(sec.heading)}</a></li>`
    )
    .join('\n            ');

  const mealIdeasHtml =
    mealIdeas.length > 0
      ? `
          <section class="blog-meal-ideas" aria-label="Gợi ý món ăn phù hợp">
            <h2 class="blog-sub-heading">🍱 Gợi ý món cơm nhà dễ áp dụng ngay</h2>
            <div class="blog-meals-grid">
              ${mealIdeas
                .map(
                  (m) => `
              <div class="blog-meal-card parchment-card">
                <div class="blog-meal-top">
                  <h3>${escapeHtml(m.name)}</h3>
                  <div class="blog-meal-tags">
                    ${m.prepTime ? `<span>⏱ ${escapeHtml(m.prepTime)}</span>` : ''}
                    ${m.cost ? `<span>💰 ${escapeHtml(m.cost)}</span>` : ''}
                  </div>
                </div>
                <p class="blog-meal-why">${escapeHtml(m.why || '')}</p>
                ${m.prepTip ? `<p class="blog-meal-tip"><strong>Mẹo bếp Mèo:</strong> ${escapeHtml(m.prepTip)}</p>` : ''}
              </div>`
                )
                .join('')}
            </div>
          </section>`
      : '';

  const midCtaHeadline = post.ctaHeadline || category.midCta.title;
  const midCtaBody = post.ctaBody || category.midCta.body;
  const midCtaHtml = `
          <aside class="blog-inline-cta parchment-card" aria-label="Gợi ý dùng App Daily Mate">
            <div class="blog-inline-cta-copy">
              <span class="wood-chip">${escapeHtml(category.midCta.chip)}</span>
              <h3>${escapeHtml(midCtaHeadline)}</h3>
              <p>${escapeHtml(midCtaBody)}</p>
              <div class="blog-inline-cta-actions">
                <a href="${escapeHtml(midCtaUrl)}" class="btn btn-wood btn-md">${escapeHtml(category.midCta.button)}</a>
                <a href="${escapeHtml(pillarUrl)}" class="btn btn-cloud btn-md">Xem ${escapeHtml(pillarTitle)}</a>
              </div>
            </div>
          </aside>`;

  const sectionsHtml = sections
    .map((sec, idx) => {
      const paragraphs = (sec.paragraphs || [])
        .filter(Boolean)
        .map((p) => `<p>${escapeHtml(p)}</p>`)
        .join('\n            ');
      const bullets =
        Array.isArray(sec.bullets) && sec.bullets.length > 0
          ? `<ul class="blog-bullet-list">\n              ${sec.bullets
              .filter(Boolean)
              .map((b) => `<li>${escapeHtml(b)}</li>`)
              .join('\n              ')}\n            </ul>`
          : '';
      const tipBox = sec.callout
        ? `<div class="blog-callout"><strong>🐾 Lưu ý nhỏ từ Bếp Mèo:</strong> ${escapeHtml(sec.callout)}</div>`
        : '';

      let block = `
          <section class="blog-section" id="muc-${idx + 1}">
            <h2>${escapeHtml(sec.heading)}</h2>
            ${paragraphs}
            ${bullets}
            ${tipBox}
          </section>`;

      if (idx === midInsertAfterIndex) {
        block += `\n${mealIdeasHtml}\n${midCtaHtml}`;
      }
      return block;
    })
    .join('\n');

  const faqHtml =
    Array.isArray(post.faq) && post.faq.length > 0
      ? `
          <section class="blog-faq" id="cau-hoi-thuong-gap">
            <h2>Câu hỏi thường gặp</h2>
            <div class="blog-faq-list">
              ${post.faq
                .map(
                  (f, i) => `
              <details class="blog-faq-item parchment-card"${i === 0 ? ' open' : ''}>
                <summary>${escapeHtml(f.question)}</summary>
                <p>${escapeHtml(f.answer)}</p>
              </details>`
                )
                .join('')}
            </div>
          </section>`
      : '';

  const disclaimerHtml = isYmyl
    ? `
          <div class="disclaimer-box blog-disclaimer">
            <strong>Lưu ý y khoa &amp; nguồn tham khảo:</strong> Nội dung tổng hợp theo ${escapeHtml(sourceCitation)}. Thông tin mang tính chất tham khảo dinh dưỡng hằng ngày, không thay thế chẩn đoán hay phác đồ điều trị của bác sĩ chuyên khoa.
          </div>`
    : `
          <div class="blog-soft-note">
            <strong>🐾 Góc nhỏ từ Bếp Mèo:</strong> Khẩu vị và định lượng có thể gia giảm linh hoạt theo sở thích cả nhà. Nếu trong gia đình có người đang theo chế độ ăn bệnh lý đặc biệt, hãy tham khảo thêm mục <a href="/#chuyen-de" class="inline-text-link">7 Chuyên đề dinh dưỡng</a> nhé!
          </div>`;

  const relatedHtml =
    relatedPosts.length > 0
      ? `
    <section class="section section-tint blog-related-section">
      <div class="container">
        <div class="blog-auto-head">
          <div>
            <span class="wood-chip">📚 Đọc tiếp cùng Bếp Mèo</span>
            <h2 class="section-title" style="margin-top:10px;">Bài viết liên quan bạn có thể thích</h2>
          </div>
          <a href="/blog" class="btn btn-cloud btn-sm">Xem toàn bộ Cẩm nang →</a>
        </div>
        <div class="blog-grid blog-grid-3">
          ${relatedPosts.slice(0, 3).map((p) => renderPostCardHtml(p, { compact: true })).join('\n          ')}
        </div>
      </div>
    </section>`
      : '';

  const badgeLabel = condition ? `${category.emoji} ${condition.label}` : `${category.emoji} ${category.label}`;

  return `<!DOCTYPE html>
<html lang="vi">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(post.title)} — Nấu Ăn Cùng Mèo</title>
  <meta name="description" content="${escapeHtml(post.metaDescription)}" />
  <meta name="theme-color" content="#F5EDDC" />
  <link rel="icon" type="image/png" href="/assets/images/favicon.png" />
  <link rel="canonical" href="${escapeHtml(canonicalUrl)}" />

  <meta property="og:url" content="${escapeHtml(canonicalUrl)}" />
  <meta property="og:type" content="article" />
  <meta property="og:locale" content="vi_VN" />
  <meta property="og:site_name" content="Nấu Ăn Cùng Mèo" />
  <meta property="og:title" content="${escapeHtml(post.title)}" />
  <meta property="og:description" content="${escapeHtml(post.metaDescription)}" />
  <meta property="og:image" content="${escapeHtml(fullCoverUrl)}" />
  <meta property="article:published_time" content="${escapeHtml(post.publishedAt)}" />

  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${escapeHtml(post.title)}" />
  <meta name="twitter:description" content="${escapeHtml(post.metaDescription)}" />
  <meta name="twitter:image" content="${escapeHtml(fullCoverUrl)}" />

  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Be+Vietnam+Pro:wght@400;500;600;700&family=Lora:ital,wght@0,500;0,600;0,700;1,500&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="/css/styles.css" />

  <script type="application/ld+json">
${escapeJsonLd(articleJsonLd)}
  </script>
  <script type="application/ld+json">
${escapeJsonLd(breadcrumbJsonLd)}
  </script>${
    faqJsonLd
      ? `\n  <script type="application/ld+json">\n${escapeJsonLd(faqJsonLd)}\n  </script>`
      : ''
  }
</head>
<body data-page-key="blog-post">
  <header class="site-header" id="top">
    <div class="container header-inner">
      <a href="/" class="brand" aria-label="Quay về trang chủ Nấu Ăn Cùng Mèo">
        <img src="/assets/images/logo-cat.png" alt="Logo Nấu Ăn Cùng Mèo" class="brand-logo" width="42" height="42" />
        <div class="brand-text">
          <span class="brand-name">Nấu Ăn Cùng Mèo</span>
          <span class="brand-sub">Cẩm nang Bếp nhà &amp; Dinh dưỡng</span>
        </div>
      </a>

      <nav class="main-nav" aria-label="Điều hướng chính">
        <a href="/" class="nav-link">Trang chủ</a>
        <a href="/#chuyen-de" class="nav-link">Chuyên đề bệnh lý</a>
        <a href="/bua-an" class="nav-link">Các bữa ăn</a>
        <a href="/blog" class="nav-link nav-link-accent">Cẩm nang</a>
        <a href="/tinh-bmi-calo" class="nav-link">Tính BMI &amp; Calo</a>
        <a href="/app" class="nav-link">App Daily Mate</a>
      </nav>

      <div class="header-actions">
        <a href="${escapeHtml(midCtaUrl)}" class="btn btn-wood btn-sm">Tải Daily Mate</a>
        <button type="button" class="menu-toggle" id="menuToggle" aria-label="Mở menu" aria-expanded="false" aria-controls="mobileDrawer">
          <span></span><span></span><span></span>
        </button>
      </div>
    </div>

    <div class="mobile-drawer" id="mobileDrawer" hidden>
      <a href="/" class="drawer-link">Trang chủ</a>
      <a href="/#chuyen-de" class="drawer-link">Thư viện 7 Chuyên đề bệnh lý</a>
      <a href="/bua-an" class="drawer-link">Thực đơn Các Bữa Ăn</a>
      <a href="/blog" class="drawer-link">Cẩm nang Bếp Mèo (Blog)</a>
      <a href="/tinh-bmi-calo" class="drawer-link">Tính BMI &amp; Calo cùng Mèo</a>
      <a href="/app" class="drawer-link">Tải App Daily Mate</a>
      <a href="/privacy" class="drawer-link">Chính sách bảo mật</a>
      <a href="${escapeHtml(midCtaUrl)}" class="btn btn-wood drawer-cta">Mở App Daily Mate</a>
    </div>
  </header>

  <main>
    <article class="blog-article-shell">
      <header class="blog-hero">
        <div class="container blog-narrow">
          <nav class="blog-breadcrumb" aria-label="Đường dẫn trang">
            <a href="/">Trang chủ</a>
            <span aria-hidden="true">›</span>
            <a href="/blog">Cẩm nang</a>
            <span aria-hidden="true">›</span>
            <a href="${escapeHtml(pillarUrl)}">${escapeHtml(condition ? condition.label : category.shortLabel)}</a>
          </nav>

          <div class="eyebrow-pill" style="margin-bottom:14px;">
            <span class="dot-warm" aria-hidden="true"></span>
            <span>${escapeHtml(badgeLabel)}</span>
          </div>

          <h1 class="blog-title">${escapeHtml(post.h1 || post.title)}</h1>
          ${post.lead ? `<p class="blog-lead">${escapeHtml(post.lead)}</p>` : ''}

          <div class="blog-meta-bar">
            <span>📅 Cập nhật: <time datetime="${escapeHtml(post.publishedAt)}">${escapeHtml(formatDateVi(post.publishedAt))}</time></span>
            <span>⏱ ${escapeHtml(String(post.readTimeMin || 4))} phút đọc</span>
            <span>📌 Chuyên mục: <a href="${escapeHtml(pillarUrl)}" class="inline-text-link">${escapeHtml(pillarTitle)}</a></span>
          </div>

          <figure class="blog-cover-card parchment-card">
            <img src="${escapeHtml(coverImage)}" alt="${escapeHtml(coverAlt)}" width="960" height="540" />
          </figure>
        </div>
      </header>

      <div class="container blog-narrow blog-content-wrap">
        <section class="blog-quick-answer parchment-card" aria-label="Tóm tắt nhanh">
          <div class="blog-quick-label">🐾 Mèo Cam trả lời nhanh</div>
          <p>${escapeHtml(post.quickAnswer)}</p>
        </section>

        <nav class="blog-toc parchment-card" aria-label="Mục lục bài viết">
          <div class="blog-toc-title">📑 Mục lục nhanh</div>
          <ol>
            ${tocHtml}
            <li><a href="#cau-hoi-thuong-gap">Câu hỏi thường gặp</a></li>
          </ol>
        </nav>

        <div class="blog-prose">
          ${sectionsHtml}

          ${
            post.catTip
              ? `
          <div class="blog-cat-tip parchment-card">
            <img src="/assets/images/logo-cat.png" alt="Mèo Cam" width="48" height="48" />
            <div>
              <strong>Mẹo nhỏ của Mèo Cam:</strong>
              <p>${escapeHtml(post.catTip)}</p>
            </div>
          </div>`
              : ''
          }

          ${faqHtml}
          ${disclaimerHtml}
        </div>
      </div>
    </article>

    <section class="section cta-section">
      <div class="container">
        <div class="cta-banner parchment-card">
          <div class="cta-content" style="max-width:760px;">
            <span class="wood-chip">${escapeHtml(category.endCta.chip)}</span>
            <h2 class="cta-title">${escapeHtml(category.endCta.title)}</h2>
            <p class="cta-desc">${escapeHtml(category.endCta.body)}</p>
            <div class="related-guides-strip" style="justify-content:flex-start;margin-bottom:18px;">
              <a href="/bua-an" class="related-pill">🍱 Các bữa ăn</a>
              <a href="/tinh-bmi-calo" class="related-pill">⚖️ Tính BMI &amp; Calo</a>
              <a href="/benh-gout" class="related-pill">Bệnh Gout</a>
              <a href="/duong-huyet" class="related-pill">Đường huyết</a>
              <a href="/cao-huyet-ap" class="related-pill">Cao huyết áp</a>
              <a href="/da-day" class="related-pill">Đau dạ dày</a>
              <a href="/gan-nhiem-mo" class="related-pill">Gan nhiễm mỡ</a>
            </div>
            <div class="cta-buttons">
              <a href="${escapeHtml(endCtaUrl)}" class="btn btn-wood btn-lg">${escapeHtml(category.endCta.button)}</a>
              <a href="${escapeHtml(pillarUrl)}" class="btn btn-cloud btn-lg">Xem ${escapeHtml(pillarTitle)}</a>
            </div>
          </div>
        </div>
      </div>
    </section>

    ${relatedHtml}
  </main>

  <footer class="site-footer">
    <div class="container footer-grid">
      <div class="footer-brand">
        <div class="footer-brand-head">
          <img src="/assets/images/logo-cat.png" alt="Logo Nấu Ăn Cùng Mèo" width="44" height="44" class="brand-logo" />
          <div>
            <strong class="brand-name">Nấu Ăn Cùng Mèo</strong>
            <p class="footer-tagline">Cơm nhà ấm bụng · Dinh dưỡng lành mạnh</p>
          </div>
        </div>
        <p class="disclaimer-box"><strong>Lưu ý:</strong> Nội dung ẩm thực &amp; dinh dưỡng từ Bếp Mèo chỉ mang tính tham khảo hằng ngày, không thay thế tư vấn chẩn đoán của bác sĩ chuyên khoa.</p>
      </div>
      <div class="footer-links">
        <h4>Khám phá nhanh</h4>
        <a href="/blog">Cẩm nang Bếp Mèo (Blog)</a>
        <a href="/bua-an">Thực đơn Các Bữa Ăn</a>
        <a href="/#chuyen-de">7 Chuyên đề bệnh lý</a>
        <a href="/tinh-bmi-calo">Tính BMI &amp; Calo</a>
        <a href="/app">App Daily Mate</a>
        <a href="/privacy">Chính sách bảo mật</a>
      </div>
      <div class="footer-mascot">
        <p class="footer-signoff">“Mỗi ngày một mâm cơm ấm bụng, cả nhà vui khỏe cùng Mèo Cam~” 🐾</p>
      </div>
    </div>
    <div class="footer-bottom">
      <div class="container footer-bottom-inner">
        <span>© <span id="currentYear">2026</span> Nấu Ăn Cùng Mèo · Đồng hành cùng Daily Mate</span>
        <a href="#top" class="back-to-top">Lên đầu trang ↑</a>
      </div>
    </div>
  </footer>

  <script src="/js/blog-page.js" defer></script>
</body>
</html>
`;
}
