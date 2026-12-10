import fs from 'node:fs';
import path from 'node:path';
import {
  ROOT_DIR,
  getVietnamDateISO,
  getVietnamWeekday,
  slugifyVi,
} from './lib/env.mjs';
import {
  CATEGORIES,
  CONDITION_PILLARS,
  WEEKDAY_CATEGORY_ROTATION,
  resolvePostMeta,
} from './lib/categories.mjs';
import { buildGroundingContext } from './lib/knowledge.mjs';
import { fetchSerpInsights } from './lib/serp.mjs';
import { callDeepSeekJson } from './lib/deepseek.mjs';
import { validateArticle } from './lib/validator.mjs';
import { renderBlogPostHtml } from './lib/template.mjs';
import { loadBlogPosts, rebuildAllBlogLinks } from './rebuild-blog-links.mjs';

const QUEUE_PATH = path.join(ROOT_DIR, 'data', 'seo-queue.json');
const POSTS_PATH = path.join(ROOT_DIR, 'data', 'blog-posts.json');
const BLOG_DIR = path.join(ROOT_DIR, 'blog');

function parseArgs(argv) {
  const envMax = Number(process.env.SEO_MAX_POSTS_PER_DAY);
  const args = {
    dryRun: false,
    force: false,
    keyword: '',
    category: '',
    condition: '',
    maxPerDay: Number.isFinite(envMax) && envMax > 0 ? Math.floor(envMax) : 2,
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--dry-run') args.dryRun = true;
    else if (token === '--force') args.force = true;
    else if (token === '--keyword' && argv[i + 1]) args.keyword = argv[++i];
    else if (token === '--category' && argv[i + 1]) args.category = argv[++i];
    else if (token === '--condition' && argv[i + 1]) args.condition = argv[++i];
    else if (token === '--max-per-day' && argv[i + 1]) {
      const parsed = Number(argv[++i]);
      if (Number.isFinite(parsed) && parsed > 0) args.maxPerDay = Math.floor(parsed);
    }
  }
  return args;
}

function loadQueue() {
  if (!fs.existsSync(QUEUE_PATH)) return [];
  const raw = JSON.parse(fs.readFileSync(QUEUE_PATH, 'utf8'));
  return Array.isArray(raw) ? raw : [];
}

function saveQueue(queue) {
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(queue, null, 2) + '\n', 'utf8');
}

function savePosts(posts) {
  fs.writeFileSync(POSTS_PATH, JSON.stringify(posts, null, 2) + '\n', 'utf8');
}

function pickNextKeyword(queue, args, posts, postsTodayCount = 0) {
  if (args.keyword) {
    const category =
      args.category && CATEGORIES[args.category]
        ? args.category
        : args.condition
          ? 'health_condition'
          : 'what_to_eat';
    return {
      item: {
        id: `adhoc-${slugifyVi(args.keyword).slice(0, 40)}`,
        keyword: args.keyword.trim(),
        category,
        condition: args.condition && CONDITION_PILLARS[args.condition] ? args.condition : null,
        intent: 'manual',
        status: 'pending',
      },
      fromQueueIndex: -1,
    };
  }

  const pending = queue
    .map((item, idx) => ({ item, idx }))
    .filter(({ item }) => item.status === 'pending');

  if (pending.length === 0) {
    throw new Error('Hàng đợi data/seo-queue.json đã hết từ khóa pending! Hãy bổ sung thêm từ khóa mới.');
  }

  // Nếu chỉ định rõ category/condition qua CLI
  if (args.category || args.condition) {
    const match = pending.find(({ item }) => {
      if (args.condition && item.condition !== args.condition) return false;
      if (args.category && item.category !== args.category) return false;
      return true;
    });
    if (match) return { item: match.item, fromQueueIndex: match.idx };
  }

  // Ưu tiên từ khóa đến từ Google Search Console (nếu có)
  const gscPriority = pending
    .filter(({ item }) => item.source === 'gsc')
    .sort((a, b) => (b.item.priority || 0) - (a.item.priority || 0));
  if (gscPriority.length > 0) {
    return { item: gscPriority[0].item, fromQueueIndex: gscPriority[0].idx };
  }

  // Xoay vòng tự động theo thứ trong tuần giờ Việt Nam (dịch thứ tự nếu cùng ngày đã đăng bài trước đó)
  const weekday = getVietnamWeekday();
  const baseOrder = WEEKDAY_CATEGORY_ROTATION[weekday] || [
    'what_to_eat',
    'health_condition',
    'appetite_mood',
    'nutrition_fit',
  ];
  const shift = postsTodayCount % baseOrder.length;
  const preferredOrder = [...baseOrder.slice(shift), ...baseOrder.slice(0, shift)];

  // Tránh lặp cùng 1 bệnh lý 2 ngày liên tiếp
  const lastCondition = posts[0]?.condition || null;

  for (const cat of preferredOrder) {
    const candidates = pending
      .filter(({ item }) => item.category === cat)
      .sort((a, b) => (b.item.priority || 0) - (a.item.priority || 0));
    if (candidates.length === 0) continue;

    if (cat === 'health_condition' && lastCondition) {
      const differentCond = candidates.find(({ item }) => item.condition !== lastCondition);
      if (differentCond) {
        return { item: differentCond.item, fromQueueIndex: differentCond.idx };
      }
    }
    return { item: candidates[0].item, fromQueueIndex: candidates[0].idx };
  }

  return { item: pending[0].item, fromQueueIndex: pending[0].idx };
}

function buildPrompts(item, meta, grounding, serpInsights = null) {
  const { category, condition, isYmyl, sourceCitation } = meta;

  const toneRules = isYmyl
    ? `CHẾ ĐỘ YMYL (DINH DƯỠNG BỆNH LÝ — ${condition ? condition.label.toUpperCase() : 'SỨC KHỎE'}):
- BẮT BUỘC bám sát số liệu thật trong dữ liệu nền được cung cấp (tài liệu ${sourceCitation}). KHÔNG tự bịa số liệu y khoa mâu thuẫn.
- TUYỆT ĐỐI KHÔNG dùng các cụm từ khẳng định chữa bệnh như: "chữa khỏi hoàn toàn", "chữa dứt điểm", "trị dứt điểm", "thay thế thuốc điều trị", "bỏ thuốc tây", "cam kết khỏi bệnh".
- Giọng văn ấm áp, rõ ràng, thực tế như người thân trong gia đình hướng dẫn đi chợ và nấu cơm nhà an toàn.`
    : `CHẾ ĐỘ BẾP NHÀ ĐỜI SỐNG (${category.label.toUpperCase()}):
- Giọng văn gần gũi, tự nhiên, ấm áp kiểu thương hiệu "Nấu Ăn Cùng Mèo" (không sáo rỗng, không dùng câu mở đầu kiểu robot "Trong cuộc sống hiện đại ngày nay...").
- Tập trung giải quyết thẳng nỗi đau thực tế của người đọc Việt Nam: ăn món gì đỡ ngán, nấu trong bao nhiêu phút, mua gì ở chợ Việt, ước lượng chi phí hợp lý, mẹo biến tấu ngon miệng.
- KHÔNG chèn giọng điệu khám chữa bệnh nặng nề nếu không cần thiết.`;

  const systemPrompt = `Bạn là biên tập viên ẩm thực & dinh dưỡng cao cấp của thương hiệu "Nấu Ăn Cùng Mèo" (đồng hành cùng ứng dụng gợi ý bữa ăn gia đình Daily Mate tại Việt Nam).
Nhiệm vụ của bạn là viết 1 bài SEO tiếng Việt chất lượng cao, hữu ích thật sự, cấu trúc chặt chẽ, tối ưu Google Search & AI Overview, trả về DUY NHẤT một JSON hợp lệ (không thêm markdown hay lời giải thích).

${toneRules}

QUY TẮC CHẤT LƯỢNG BẮT BUỘC:
1. Tổng độ dài nội dung bài viết phải từ 1.000 đến 1.500 từ tiếng Việt giàu thông tin thực tế, dễ đọc trên điện thoại.
2. Không viết chung chung; ưu tiên lồng ghép các món ăn, thời gian nấu, chi phí và nguyên liệu quen thuộc ở chợ Việt (tận dụng danh sách món thật trong dữ liệu nền khi phù hợp).
3. "quickAnswer" phải trả lời thẳng câu hỏi của từ khóa trong 2–3 câu ngắn gọn, rõ ràng (55–90 từ).
4. "sections" gồm 4 đến 5 mục H2 logic, mỗi mục có 2–3 đoạn văn ngắn (paragraphs) và danh sách gạch đầu dòng cụ thể (bullets), có thể thêm 1 "callout" mẹo thực tế.
5. "mealIdeas" gồm đúng 3–4 món ăn cụ thể phù hợp nhất với từ khóa (tên món, thời gian nấu, chi phí ước lượng, lý do hợp, mẹo nấu ngon).
6. "faq" gồm 3–4 câu hỏi thực tế người Việt hay tìm trên Google kèm câu trả lời ngắn gọn, chính xác.
7. "ctaHeadline" và "ctaBody" viết ngắn gọn, tự nhiên dẫn người đọc sang app Daily Mate (tính năng: gợi ý món theo thời tiết, quét tủ lạnh, lọc khẩu vị, lọc bệnh lý & hồ sơ gia đình).

ĐỊNH DẠNG JSON BẮT BUỘC:
{
  "slug": "slug-tieng-viet-khong-dau-gach-ngang",
  "title": "Tiêu đề SEO hấp dẫn 50-65 ký tự chứa từ khóa chính",
  "metaDescription": "Mô tả SEO 130-160 ký tự kích thích click, tự nhiên",
  "h1": "Tiêu đề H1 rõ ràng, tự nhiên",
  "lead": "Đoạn sapo mở bài 2 câu đi thẳng vào nỗi đau của người đọc",
  "quickAnswer": "Câu trả lời nhanh 2-3 câu rõ ràng ngay đầu bài",
  "sections": [
    {
      "heading": "Tiêu đề H2 cụ thể",
      "paragraphs": ["Đoạn văn 1...", "Đoạn văn 2..."],
      "bullets": ["Ý cụ thể 1", "Ý cụ thể 2", "Ý cụ thể 3"],
      "callout": "Mẹo thực tế ngắn gọn (có thể để chuỗi rỗng nếu không cần)"
    }
  ],
  "mealIdeas": [
    {
      "name": "Tên món ăn Việt cụ thể",
      "prepTime": "15 phút",
      "cost": "~35k",
      "why": "Lý do món này cực hợp với ngữ cảnh từ khóa",
      "prepTip": "1 mẹo nấu để ngon hơn hoặc dễ tiêu hơn"
    }
  ],
  "catTip": "1 lời nhắn ngắn ấm áp từ Mèo Cam (1-2 câu)",
  "faq": [
    { "question": "Câu hỏi 1?", "answer": "Trả lời ngắn gọn 2-3 câu." }
  ],
  "ctaHeadline": "Tiêu đề CTA mời dùng app Daily Mate hợp đúng bài này",
  "ctaBody": "Mô tả CTA 1-2 câu ngắn gọn"
}`;

  const serpBlock = serpInsights
    ? `\nDỮ LIỆU TÌM KIẾM GOOGLE VIỆT NAM THỰC TẾ (từ ${serpInsights.source} — hãy phủ đủ các ý/câu hỏi người dùng hay tìm, nhưng viết hay hơn và gắn món thật của Daily Mate):\n${JSON.stringify(
        serpInsights,
        null,
        2
      )}\n`
    : '';

  const userPrompt = `Hãy viết bài SEO chuẩn cho từ khóa sau:
- Từ khóa chính: "${item.keyword}"
- Góc tiếp cận / Ý định tìm kiếm: "${item.angle || item.intent || 'Giải đáp trực tiếp kèm gợi ý món ăn dễ nấu tại nhà'}"
- Nhóm chủ đề: "${category.label}" (${category.id})${condition ? `\n- Chuyên đề bệnh lý: "${condition.label}"` : ''}

DỮ LIỆU NỀN THẬT TỪ KHO BẾP MÈO (hãy tận dụng tự nhiên khi phù hợp):
${JSON.stringify(grounding, null, 2)}
${serpBlock}
Trả về JSON đúng schema đã quy định.`;

  return { systemPrompt, userPrompt };
}

function writeGitHubOutput(kv) {
  const outputPath = process.env.GITHUB_OUTPUT;
  if (!outputPath) return;
  const lines = Object.entries(kv).map(([k, v]) => `${k}=${String(v).replace(/\r?\n/g, ' ')}`);
  fs.appendFileSync(outputPath, lines.join('\n') + '\n', 'utf8');
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const today = getVietnamDateISO();
  const posts = loadBlogPosts();

  const postsToday = posts.filter((p) => p.publishedAt === today);

  if (!args.dryRun && !args.force && !args.keyword) {
    if (postsToday.length >= args.maxPerDay) {
      const slugs = postsToday.map((p) => p.slug).join(', ');
      console.log(
        `[Daily SEO] Hôm nay (${today}) đã đủ ${postsToday.length}/${args.maxPerDay} bài (${slugs}). Dùng --force nếu muốn sinh thêm.`
      );
      writeGitHubOutput({ generated: 'false', reason: 'daily_limit_reached' });
      return;
    }
  }

  const queue = loadQueue();
  const { item, fromQueueIndex } = pickNextKeyword(queue, args, posts, postsToday.length);
  const meta = resolvePostMeta(item);
  const grounding = buildGroundingContext(item, posts);
  const existingSlugs = new Set(posts.map((p) => p.slug));

  console.log(`[Daily SEO] Đang viết bài cho từ khóa: "${item.keyword}"`);
  console.log(
    `[Daily SEO] Nhóm: ${meta.category.label}${meta.condition ? ` (${meta.condition.label})` : ''} | YMYL=${meta.isYmyl}`
  );

  const serpInsights = await fetchSerpInsights(item.keyword);
  if (serpInsights) {
    console.log(
      `[Daily SEO] Đã nạp dữ liệu Google (${serpInsights.source}): ${serpInsights.topResults.length} top kết quả, ${serpInsights.peopleAlsoAsk.length} câu hỏi PAA, ${serpInsights.relatedSearches.length} gợi ý liên quan.`
    );
  }

  const { systemPrompt, userPrompt } = buildPrompts(item, meta, grounding, serpInsights);

  let result = await callDeepSeekJson({
    systemPrompt,
    userPrompt,
    temperature: meta.isYmyl ? 0.35 : 0.55,
  });

  let article = result.data;
  let validation = validateArticle(article, {
    isYmyl: meta.isYmyl,
    existingSlugs,
    preferredSlug: item.slug || '',
  });

  // Nếu lần 1 chưa đạt guardrails, tự sửa 1 vòng với lỗi cụ thể
  if (!validation.ok) {
    console.warn(`[Daily SEO] Lần 1 chưa đạt kiểm duyệt: ${validation.errors.join(' | ')}`);
    console.log('[Daily SEO] Đang yêu cầu DeepSeek tự chỉnh sửa lại theo danh sách lỗi...');
    const fixPrompt = `${userPrompt}

BẢN NHÁP TRƯỚC BỊ LỖI KIỂM DUYỆT, HÃY SỬA TRIỆT ĐỂ CÁC LỖI SAU VÀ TRẢ VỀ JSON HOÀN CHỈNH:
- ${validation.errors.join('\n- ')}

Bản nháp cần sửa:
${JSON.stringify(article)}`;

    result = await callDeepSeekJson({
      systemPrompt,
      userPrompt: fixPrompt,
      temperature: 0.3,
    });
    article = result.data;
    validation = validateArticle(article, {
      isYmyl: meta.isYmyl,
      existingSlugs,
      preferredSlug: item.slug || '',
    });
  }

  if (!validation.ok) {
    throw new Error(`Bài viết không đạt kiểm duyệt sau 2 lần thử:\n- ${validation.errors.join('\n- ')}`);
  }

  if (validation.warnings.length > 0) {
    console.warn(`[Daily SEO] Cảnh báo nhẹ: ${validation.warnings.join(' | ')}`);
  }

  const slug = validation.normalizedSlug;
  const postRecord = {
    slug,
    title: article.title.trim(),
    h1: (article.h1 || article.title).trim(),
    metaDescription: article.metaDescription.trim(),
    excerpt: (article.lead || article.quickAnswer || article.metaDescription).trim().slice(0, 180),
    keyword: item.keyword,
    category: meta.category.id,
    condition: meta.condition ? meta.condition.id : null,
    pillarUrl: meta.pillarUrl,
    coverImage: meta.coverImage,
    coverAlt: meta.coverAlt,
    publishedAt: today,
    readTimeMin: validation.stats.readTimeMin,
    wordCount: validation.stats.wordCount,
  };

  console.log(
    `[Daily SEO] Đạt chuẩn! slug="${slug}" | ${validation.stats.wordCount} từ | ${validation.stats.sectionCount} mục H2 | ${validation.stats.faqCount} FAQ`
  );
  if (result.usage) {
    console.log(
      `[Daily SEO] Token usage: prompt=${result.usage.prompt_tokens}, completion=${result.usage.completion_tokens}, total=${result.usage.total_tokens}`
    );
  }

  if (args.dryRun) {
    console.log('[Daily SEO] --dry-run bật: Không ghi file. Tóm tắt kết quả:');
    console.log(JSON.stringify(postRecord, null, 2));
    return;
  }

  fs.mkdirSync(BLOG_DIR, { recursive: true });

  const relatedPosts = posts
    .filter((p) => {
      if (p.slug === slug) return false;
      if (postRecord.condition && p.condition === postRecord.condition) return true;
      return p.category === postRecord.category;
    })
    .slice(0, 3);

  const html = renderBlogPostHtml({
    post: { ...article, ...postRecord },
    meta,
    relatedPosts,
  });

  const outHtmlPath = path.join(BLOG_DIR, `${slug}.html`);
  fs.writeFileSync(outHtmlPath, html, 'utf8');

  const updatedPosts = [postRecord, ...posts.filter((p) => p.slug !== slug)];
  savePosts(updatedPosts);

  if (fromQueueIndex >= 0 && queue[fromQueueIndex]) {
    queue[fromQueueIndex].status = 'published';
    queue[fromQueueIndex].slug = slug;
    queue[fromQueueIndex].publishedAt = today;
    saveQueue(queue);
  }

  rebuildAllBlogLinks();

  writeGitHubOutput({
    generated: 'true',
    slug,
    title: postRecord.title,
    category: meta.category.label,
    url: `https://dailymate.blog/blog/${slug}`,
  });

  console.log(`[Daily SEO] Hoàn tất! File mới: blog/${slug}.html`);
}

main().catch((err) => {
  console.error(`[Daily SEO] LỖI: ${err.message}`);
  process.exit(1);
});
