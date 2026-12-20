import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, loadDotEnv } from './lib/env.mjs';

const DEFAULT_SITE_URL = 'https://dailymate.blog';
const DEFAULT_KEY = 'b322549deaab4be09dfaa629415561a0';
const INDEXNOW_ENDPOINT = 'https://api.indexnow.org/IndexNow';
const MAX_URLS_PER_BATCH = 10000;

function parseArgs(argv) {
  const args = {
    urls: [],
    dryRun: false,
    optional: false,
    waitSeconds: 0,
  };
  for (let i = 0; i < argv.length; i++) {
    const token = argv[i];
    if (token === '--dry-run') {
      args.dryRun = true;
    } else if (token === '--optional') {
      args.optional = true;
    } else if (token === '--url' && argv[i + 1]) {
      args.urls.push(argv[++i].trim());
    } else if (token === '--wait-seconds' && argv[i + 1]) {
      args.waitSeconds = Math.max(0, Number.parseInt(argv[++i], 10) || 0);
    }
  }
  return args;
}

function resolveKey() {
  const envKey = String(process.env.INDEXNOW_KEY || '').trim();
  if (envKey) return envKey;

  const defaultKeyFile = path.join(ROOT_DIR, `${DEFAULT_KEY}.txt`);
  if (fs.existsSync(defaultKeyFile)) {
    const val = fs.readFileSync(defaultKeyFile, 'utf8').trim();
    if (val) return val;
  }

  return '';
}

function readSitemapUrls(sitemapPath = path.join(ROOT_DIR, 'sitemap.xml')) {
  if (!fs.existsSync(sitemapPath)) {
    throw new Error(`Không tìm thấy ${sitemapPath}`);
  }
  const xml = fs.readFileSync(sitemapPath, 'utf8');
  const matches = [...xml.matchAll(/<loc>\s*([^<\s]+)\s*<\/loc>/gi)];
  return [...new Set(matches.map((m) => m[1].trim()).filter(Boolean))];
}

function chunkArray(items, size) {
  const chunks = [];
  for (let i = 0; i < items.length; i += size) {
    chunks.push(items.slice(i, i + size));
  }
  return chunks;
}

async function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function main() {
  loadDotEnv();
  const args = parseArgs(process.argv.slice(2));
  const siteUrl = String(process.env.SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, '');
  const host = new URL(siteUrl).host;
  const key = resolveKey();

  if (!key) {
    const msg = `Không tìm thấy IndexNow key (INDEXNOW_KEY hoặc file ${DEFAULT_KEY}.txt).`;
    if (args.optional) {
      console.warn(`[IndexNow] Bỏ qua: ${msg}`);
      return;
    }
    throw new Error(msg);
  }

  const keyLocation = `${siteUrl}/${key}.txt`;
  const rawUrls = args.urls.length > 0 ? args.urls : readSitemapUrls();
  const urlList = [...new Set(rawUrls.filter((u) => {
    try {
      return new URL(u).host === host;
    } catch {
      return false;
    }
  }))];

  if (urlList.length === 0) {
    console.warn('[IndexNow] Không có URL hợp lệ nào để gửi.');
    return;
  }

  if (args.dryRun) {
    console.log('[IndexNow] DRY RUN — payload sẽ gửi:');
    console.log(JSON.stringify({
      endpoint: INDEXNOW_ENDPOINT,
      host,
      key,
      keyLocation,
      urlCount: urlList.length,
      urlList,
    }, null, 2));
    return;
  }

  if (args.waitSeconds > 0) {
    console.log(`[IndexNow] Đợi ${args.waitSeconds}s để Vercel deploy xong...`);
    await sleep(args.waitSeconds * 1000);
  }

  // Kiểm tra nhanh keyLocation đã truy cập được trên production chưa
  try {
    const keyRes = await fetch(keyLocation);
    const keyText = keyRes.ok ? (await keyRes.text()).trim() : '';
    if (!keyRes.ok || keyText !== key) {
      const msg = `File xác thực chưa sẵn sàng tại ${keyLocation} (HTTP ${keyRes.status}). Hãy push & deploy Vercel trước rồi chạy lại.`;
      if (args.optional) {
        console.warn(`[IndexNow] Bỏ qua: ${msg}`);
        return;
      }
      throw new Error(msg);
    }
  } catch (err) {
    if (args.optional) {
      console.warn(`[IndexNow] Không kiểm tra được ${keyLocation}: ${err.message}`);
      return;
    }
    throw err;
  }

  const batches = chunkArray(urlList, MAX_URLS_PER_BATCH);
  for (let idx = 0; idx < batches.length; idx++) {
    const batch = batches[idx];
    const payload = {
      host,
      key,
      keyLocation,
      urlList: batch,
    };

    const res = await fetch(INDEXNOW_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json; charset=utf-8' },
      body: JSON.stringify(payload),
    });

    const bodyText = await res.text();
    if (res.status === 200 || res.status === 202) {
      console.log(`[IndexNow] Batch ${idx + 1}/${batches.length}: Thành công (HTTP ${res.status}) — đã gửi ${batch.length} URL.`);
    } else {
      const msg = `Batch ${idx + 1}/${batches.length} thất bại (HTTP ${res.status}): ${bodyText || 'no body'}`;
      if (args.optional) {
        console.warn(`[IndexNow] Cảnh báo: ${msg}`);
        return;
      }
      throw new Error(msg);
    }
  }
}

main().catch((err) => {
  console.error(`[IndexNow] Lỗi: ${err.message}`);
  process.exit(1);
});
