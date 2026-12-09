import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, slugifyVi, getVietnamDateISO } from './lib/env.mjs';
import {
  classifyVietnameseQuery,
  getGoogleAccessToken,
  getGscConfig,
  isBrandedQuery,
  querySearchAnalytics,
} from './lib/gsc.mjs';

const QUEUE_PATH = path.join(ROOT_DIR, 'data', 'seo-queue.json');
const POSTS_PATH = path.join(ROOT_DIR, 'data', 'blog-posts.json');

function parseArgs(argv) {
  const args = {
    optional: false,
    dryRun: false,
    days: 28,
    minImpressions: 5,
    maxAdd: 10,
  };
  for (let i = 0; i < argv.length; i++) {
    const t = argv[i];
    if (t === '--optional') args.optional = true;
    else if (t === '--dry-run') args.dryRun = true;
    else if (t === '--days' && argv[i + 1]) args.days = Number(argv[++i]) || 28;
    else if (t === '--min-impressions' && argv[i + 1]) args.minImpressions = Number(argv[++i]) || 5;
    else if (t === '--max-add' && argv[i + 1]) args.maxAdd = Number(argv[++i]) || 10;
  }
  return args;
}

function readJson(p, fallback = []) {
  if (!fs.existsSync(p)) return fallback;
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function isSimilarKeyword(a, b) {
  const sa = slugifyVi(a);
  const sb = slugifyVi(b);
  if (!sa || !sb) return false;
  if (sa === sb || sa.includes(sb) || sb.includes(sa)) return true;

  const setA = new Set(sa.split('-').filter((w) => w.length > 1));
  const setB = new Set(sb.split('-').filter((w) => w.length > 1));
  if (setA.size === 0 || setB.size === 0) return false;
  let overlap = 0;
  for (const w of setA) {
    if (setB.has(w)) overlap++;
  }
  const union = new Set([...setA, ...setB]).size;
  return union > 0 && overlap / union >= 0.65;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const { siteUrl, credentials, source } = getGscConfig();

  if (!credentials) {
    const msg =
      '[GSC Sync] Chưa cấu hình GSC_SERVICE_ACCOUNT_JSON hoặc GSC_SERVICE_ACCOUNT_FILE (gsc-key.json).';
    if (args.optional) {
      console.log(`${msg} Bỏ qua bước đồng bộ GSC.`);
      return;
    }
    throw new Error(msg);
  }

  console.log(`[GSC Sync] Đang kết nối Google Search Console cho "${siteUrl}" (nguồn key: ${source})...`);
  const accessToken = await getGoogleAccessToken(credentials);

  const [queryRows, pageRows] = await Promise.all([
    querySearchAnalytics({ accessToken, siteUrl, days: args.days, dimensions: ['query'], rowLimit: 250 }),
    querySearchAnalytics({ accessToken, siteUrl, days: args.days, dimensions: ['page'], rowLimit: 25 }),
  ]);

  console.log(
    `[GSC Sync] Kết nối THÀNH CÔNG! ${args.days} ngày qua có ${queryRows.length} từ khóa và ${pageRows.length} trang phát sinh dữ liệu.`
  );

  if (pageRows.length > 0) {
    console.log('[GSC Sync] Top trang đang có hiển thị:');
    pageRows.slice(0, 5).forEach((r) => {
      console.log(
        `  - ${r.keys[0]} | clicks=${r.clicks} | impressions=${r.impressions} | pos=${r.position.toFixed(1)}`
      );
    });
  }

  if (queryRows.length === 0) {
    console.log('[GSC Sync] Chưa có từ khóa nào đủ dữ liệu trong kỳ này (web còn mới). Giữ nguyên seo-queue.json.');
    return;
  }

  // Lọc các từ khóa "cơ hội vàng" kiểu Vaultaire: có impressions, CTR thấp / chưa lên top 5
  const opportunities = queryRows
    .map((r) => ({
      query: String(r.keys?.[0] || '').trim(),
      clicks: Number(r.clicks || 0),
      impressions: Number(r.impressions || 0),
      ctr: Number(r.ctr || 0),
      position: Number(r.position || 100),
    }))
    .filter((r) => {
      if (!r.query || r.query.split(/\s+/).length < 2) return false;
      if (isBrandedQuery(r.query)) return false;
      if (r.impressions < args.minImpressions) return false;
      // Ưu tiên từ khóa đang đứng ngoài top 4 (vị trí >= 5) hoặc CTR thấp (< 5%)
      return r.position >= 5 || r.ctr < 0.05;
    })
    .sort((a, b) => {
      // Điểm cơ hội = impressions * (1 - ctr) ưu tiên hạng 8..50
      const score = (x) => x.impressions * (1 - x.ctr) * (x.position >= 8 && x.position <= 55 ? 1.5 : 1);
      return score(b) - score(a);
    });

  console.log(`[GSC Sync] Tìm thấy ${opportunities.length} từ khóa cơ hội (impressions >= ${args.minImpressions}):`);
  opportunities.slice(0, 10).forEach((o) => {
    console.log(
      `  • "${o.query}" | imp=${o.impressions} | clicks=${o.clicks} | pos=${o.position.toFixed(1)}`
    );
  });

  const queue = readJson(QUEUE_PATH, []);
  const posts = readJson(POSTS_PATH, []);
  const existingKeywords = [
    ...queue.map((q) => q.keyword),
    ...posts.map((p) => p.keyword || p.title),
  ];

  const today = getVietnamDateISO();
  const toAdd = [];

  for (const opp of opportunities) {
    if (toAdd.length >= args.maxAdd) break;
    const duplicate = existingKeywords.some((k) => isSimilarKeyword(k, opp.query));
    if (duplicate) continue;

    const { category, condition } = classifyVietnameseQuery(opp.query);
    const slug = slugifyVi(opp.query).slice(0, 48);

    toAdd.push({
      id: `gsc-${slug}`,
      keyword: opp.query,
      category,
      condition,
      source: 'gsc',
      priority: Math.min(100, 20 + Math.round(opp.impressions / 2)),
      angle: `Từ khóa thực tế từ Google Search Console (hạng TB ${opp.position.toFixed(
        1
      )}, ${opp.impressions} lượt hiển thị, ${opp.clicks} click) — giải đáp trực diện & chèn CTA tải app`,
      gscStats: {
        impressions: opp.impressions,
        clicks: opp.clicks,
        position: Number(opp.position.toFixed(1)),
        syncedAt: today,
      },
      status: 'pending',
    });
    existingKeywords.push(opp.query);
  }

  if (toAdd.length === 0) {
    console.log('[GSC Sync] Không có từ khóa cơ hội mới nào cần thêm (đã có sẵn trong hàng đợi hoặc đã viết).');
    return;
  }

  if (args.dryRun) {
    console.log(`[GSC Sync] --dry-run bật: Sẽ thêm ${toAdd.length} từ khóa GSC vào đầu data/seo-queue.json.`);
    return;
  }

  const nextQueue = [...toAdd, ...queue];
  fs.writeFileSync(QUEUE_PATH, JSON.stringify(nextQueue, null, 2) + '\n', 'utf8');
  console.log(`[GSC Sync] Đã thêm ${toAdd.length} từ khóa GSC ưu tiên cao vào đầu data/seo-queue.json!`);
}

main().catch((err) => {
  console.error(`[GSC Sync] LỖI: ${err.message}`);
  process.exit(1);
});
