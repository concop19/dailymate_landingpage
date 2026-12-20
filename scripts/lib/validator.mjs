import { slugifyVi } from './env.mjs';

const PROHIBITED_YMYL_PHRASES = [
  'chữa khỏi hoàn toàn',
  'chữa dứt điểm',
  'trị dứt điểm',
  'khỏi bệnh hoàn toàn',
  'thay thế thuốc điều trị',
  'thay thế phác đồ điều trị',
  'bỏ thuốc tây',
  'ngừng uống thuốc bác sĩ',
  'cam kết khỏi bệnh',
  'đặc trị khỏi',
];

function countWords(text) {
  return String(text || '')
    .replace(/<[^>]+>/g, ' ')
    .trim()
    .split(/\s+/)
    .filter(Boolean).length;
}

function collectArticleText(article) {
  const parts = [
    article.title,
    article.metaDescription,
    article.h1,
    article.lead,
    article.quickAnswer,
    article.catTip,
  ];
  for (const s of article.sections || []) {
    parts.push(s.heading);
    for (const p of s.paragraphs || []) parts.push(p);
    for (const b of s.bullets || []) parts.push(b);
  }
  for (const m of article.mealIdeas || []) {
    parts.push(m.name, m.why, m.prepTip);
  }
  for (const f of article.faq || []) {
    parts.push(f.question, f.answer);
  }
  return parts.filter(Boolean).join(' ');
}

/**
 * Kiểm duyệt chất lượng SEO & an toàn YMYL trước khi xuất bản bài HTML tĩnh.
 */
export function validateArticle(article, { isYmyl = false, existingSlugs = new Set(), preferredSlug = '' } = {}) {
  const errors = [];
  const warnings = [];

  if (!article || typeof article !== 'object') {
    return { ok: false, errors: ['Payload JSON không hợp lệ.'], warnings, stats: { wordCount: 0 } };
  }

  const normalizedSlug = slugifyVi(preferredSlug || article.slug || article.h1 || article.title);
  if (!normalizedSlug || normalizedSlug.length < 6) {
    errors.push('Slug quá ngắn hoặc không hợp lệ.');
  }
  if (existingSlugs.has(normalizedSlug)) {
    errors.push(`Slug "${normalizedSlug}" đã tồn tại.`);
  }

  const title = String(article.title || '').trim();
  const metaDescription = String(article.metaDescription || '').trim();
  const h1 = String(article.h1 || '').trim();
  const quickAnswer = String(article.quickAnswer || '').trim();

  if (title.length < 25 || title.length > 90) {
    errors.push(`title phải từ 25–90 ký tự (hiện tại: ${title.length}).`);
  }
  if (metaDescription.length < 120 || metaDescription.length > 160) {
    errors.push(`metaDescription phải từ 120–160 ký tự (hiện tại: ${metaDescription.length}).`);
  }
  if (h1.length < 15) {
    errors.push('Thiếu tiêu đề h1 rõ ràng.');
  }
  if (quickAnswer.length < 50) {
    errors.push('quickAnswer quá ngắn (cần tối thiểu 50 ký tự để tối ưu Featured Snippet).');
  }

  const sections = Array.isArray(article.sections) ? article.sections : [];
  if (sections.length < 4) {
    errors.push(`Cần tối thiểu 4 mục H2 trong sections (hiện tại: ${sections.length}).`);
  } else {
    sections.forEach((sec, idx) => {
      if (!sec?.heading || String(sec.heading).trim().length < 6) {
        errors.push(`Mục section #${idx + 1} thiếu heading.`);
      }
      const pCount = Array.isArray(sec?.paragraphs) ? sec.paragraphs.filter(Boolean).length : 0;
      const bCount = Array.isArray(sec?.bullets) ? sec.bullets.filter(Boolean).length : 0;
      if (pCount === 0 && bCount === 0) {
        errors.push(`Mục section #${idx + 1} bị rỗng nội dung.`);
      }
    });
  }

  const faq = Array.isArray(article.faq) ? article.faq : [];
  if (faq.length < 3) {
    errors.push(`Cần tối thiểu 3 câu hỏi FAQ (hiện tại: ${faq.length}).`);
  }

  const fullText = collectArticleText(article);
  const wordCount = countWords(fullText);
  if (wordCount < 700) {
    errors.push(`Bài viết quá ngắn (${wordCount} từ, yêu cầu tối thiểu 700 từ).`);
  } else if (wordCount > 2600) {
    warnings.push(`Bài viết hơi dài (${wordCount} từ).`);
  }

  const lowerText = fullText.toLowerCase();
  for (const phrase of PROHIBITED_YMYL_PHRASES) {
    if (lowerText.includes(phrase)) {
      if (isYmyl) {
        errors.push(`Vi phạm quy tắc YMYL: xuất hiện cụm từ cấm "${phrase}".`);
      } else {
        warnings.push(`Xuất hiện cụm từ nhạy cảm "${phrase}" trong bài đời sống.`);
      }
    }
  }

  return {
    ok: errors.length === 0,
    errors,
    warnings,
    normalizedSlug,
    stats: {
      wordCount,
      readTimeMin: Math.max(3, Math.ceil(wordCount / 220)),
      sectionCount: sections.length,
      faqCount: faq.length,
    },
  };
}
