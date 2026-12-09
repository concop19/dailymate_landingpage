import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { ROOT_DIR, loadDotEnv, slugifyVi } from './env.mjs';

const TOKEN_URI = 'https://oauth2.googleapis.com/token';
const GSC_SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

function base64UrlEncode(input) {
  return Buffer.from(input)
    .toString('base64')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/g, '');
}

function parseServiceAccountJson(raw) {
  const trimmed = String(raw || '').trim();
  if (!trimmed) return null;
  if (trimmed.startsWith('{')) {
    return JSON.parse(trimmed);
  }
  // Cho phép truyền dạng base64 trong GitHub Secrets
  const decoded = Buffer.from(trimmed, 'base64').toString('utf8').trim();
  if (decoded.startsWith('{')) {
    return JSON.parse(decoded);
  }
  throw new Error('GSC_SERVICE_ACCOUNT_JSON không phải JSON hoặc base64 JSON hợp lệ.');
}

/**
 * Đọc cấu hình Google Search Console từ .env hoặc GitHub Secrets.
 * Không bao giờ in private_key ra console.
 */
export function getGscConfig() {
  loadDotEnv();
  const siteUrl = process.env.GSC_SITE_URL || 'sc-domain:dailymate.blog';

  if (process.env.GSC_SERVICE_ACCOUNT_JSON) {
    const credentials = parseServiceAccountJson(process.env.GSC_SERVICE_ACCOUNT_JSON);
    return { siteUrl, credentials, source: 'env:GSC_SERVICE_ACCOUNT_JSON' };
  }

  const candidatePaths = [];
  if (process.env.GSC_SERVICE_ACCOUNT_FILE) {
    candidatePaths.push(path.resolve(ROOT_DIR, process.env.GSC_SERVICE_ACCOUNT_FILE));
  }
  candidatePaths.push(path.join(ROOT_DIR, 'gsc-key.json'));

  for (const p of candidatePaths) {
    if (fs.existsSync(p)) {
      const credentials = JSON.parse(fs.readFileSync(p, 'utf8'));
      return { siteUrl, credentials, source: path.basename(p) };
    }
  }

  return { siteUrl, credentials: null, source: null };
}

/**
 * Ký JWT RS256 bằng Node crypto thuần (0 dependencies) để đổi lấy Google OAuth2 Access Token.
 */
export async function getGoogleAccessToken(credentials) {
  if (!credentials?.client_email || !credentials?.private_key) {
    throw new Error('File Service Account JSON thiếu client_email hoặc private_key.');
  }

  const now = Math.floor(Date.now() / 1000);
  const header = base64UrlEncode(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claimSet = base64UrlEncode(
    JSON.stringify({
      iss: credentials.client_email,
      scope: GSC_SCOPE,
      aud: credentials.token_uri || TOKEN_URI,
      iat: now,
      exp: now + 3600,
    })
  );

  const unsignedJwt = `${header}.${claimSet}`;
  const signer = crypto.createSign('RSA-SHA256');
  signer.update(unsignedJwt);
  signer.end();
  const signature = base64UrlEncode(signer.sign(credentials.private_key));
  const assertion = `${unsignedJwt}.${signature}`;

  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion,
  });

  const resp = await fetch(credentials.token_uri || TOKEN_URI, {
    method: 'POST',
    headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
    body: body.toString(),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Không lấy được Google OAuth token (HTTP ${resp.status}): ${errText.slice(0, 250)}`);
  }

  const data = await resp.json();
  if (!data.access_token) {
    throw new Error('Google OAuth không trả về access_token.');
  }
  return data.access_token;
}

function isoDateDaysAgo(daysAgo) {
  const d = new Date(Date.now() - daysAgo * 86_400_000);
  return d.toISOString().slice(0, 10);
}

/**
 * Gọi Google Search Console Search Analytics API.
 */
export async function querySearchAnalytics({
  accessToken,
  siteUrl,
  days = 28,
  dimensions = ['query'],
  rowLimit = 250,
}) {
  const encodedSite = encodeURIComponent(siteUrl);
  const url = `https://www.googleapis.com/webmasters/v3/sites/${encodedSite}/searchAnalytics/query`;

  const resp = await fetch(url, {
    method: 'POST',
    headers: {
      Authorization: `Bearer ${accessToken}`,
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      startDate: isoDateDaysAgo(days + 2),
      endDate: isoDateDaysAgo(2),
      dimensions,
      rowLimit,
      type: 'web',
    }),
  });

  if (!resp.ok) {
    const errText = await resp.text().catch(() => '');
    throw new Error(`Google Search Console API HTTP ${resp.status}: ${errText.slice(0, 350)}`);
  }

  const data = await resp.json();
  return Array.isArray(data.rows) ? data.rows : [];
}

/**
 * Tự phân loại từ khóa từ GSC vào đúng 4 nhóm chủ đề & 7 chuyên đề bệnh lý của Daily Mate.
 */
export function classifyVietnameseQuery(query) {
  const q = slugifyVi(query);

  const conditionRules = [
    { id: 'gout', patterns: ['gout', 'gut', 'acid-uric', 'axit-uric', 'purin'] },
    { id: 'diabetes', patterns: ['tieu-duong', 'dai-thao-duong', 'duong-huyet', 'duong-trong-mau', 'chi-so-gi'] },
    { id: 'hypertension', patterns: ['huyet-ap', 'tang-huyet-ap', 'an-nhat', 'giam-muoi'] },
    { id: 'kidney', patterns: ['benh-than', 'suy-than', 'loc-mau', 'kali', 'phot-pho', 'than-man'] },
    { id: 'stomach', patterns: ['da-day', 'trao-nguoc', 'gerd', 'bao-tu', 'viem-loet', 'o-chua'] },
    { id: 'fatty_liver', patterns: ['gan-nhiem-mo', 'men-gan', 'giai-doc-gan'] },
    { id: 'heart', patterns: ['tim-mach', 'mo-mau', 'cholesterol', 'xo-vua'] },
  ];

  for (const rule of conditionRules) {
    if (rule.patterns.some((p) => q.includes(p))) {
      return { category: 'health_condition', condition: rule.id };
    }
  }

  if (['bmi', 'tdee', 'calo', 'giam-can', 'giu-dang', 'mo-bung', 'eat-clean'].some((p) => q.includes(p))) {
    return { category: 'nutrition_fit', condition: null };
  }

  if (
    ['chan-an', 'chan-com', 'an-khong-ngon', 'dang-mieng', 'mat-vi-giac', 'om-day', 'met-moi', 'doi-vi', 'giai-ngan', 'day-bung', 'kho-tieu'].some(
      (p) => q.includes(p)
    )
  ) {
    return { category: 'appetite_mood', condition: null };
  }

  return { category: 'what_to_eat', condition: null };
}

export function isBrandedQuery(query) {
  const q = slugifyVi(query);
  return ['dailymate', 'daily-mate', 'nau-an-cung-meo', 'dailyeat'].some((b) => q.includes(b));
}
