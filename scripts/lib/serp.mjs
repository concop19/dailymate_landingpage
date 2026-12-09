import { loadDotEnv } from './env.mjs';

/**
 * Lấy gợi ý tìm kiếm thật từ Google Suggest Việt Nam (miễn phí 100%, không cần API key).
 */
export async function fetchGoogleSuggest(keyword) {
  try {
    const url = `https://suggestqueries.google.com/complete/search?client=firefox&hl=vi&gl=vn&q=${encodeURIComponent(
      keyword
    )}`;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const resp = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0' },
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!resp.ok) return [];
    const data = await resp.json();
    const suggestions = Array.isArray(data?.[1]) ? data[1] : [];
    return suggestions.slice(0, 8);
  } catch {
    return [];
  }
}

/**
 * Gọi Serper.dev Google Search API (nếu có SERPER_API_KEY) để đọc Top 5 đối thủ Google VN,
 * mục "Mọi người cũng hỏi" (People Also Ask) và "Tìm kiếm liên quan".
 */
export async function fetchSerperSearch(keyword) {
  loadDotEnv();
  const apiKey = process.env.SERPER_API_KEY || '';
  if (!apiKey) return null;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12_000);

  try {
    const resp = await fetch('https://google.serper.dev/search', {
      method: 'POST',
      headers: {
        'X-API-KEY': apiKey,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        q: keyword,
        gl: 'vn',
        hl: 'vi',
        num: 5,
      }),
      signal: controller.signal,
    });
    clearTimeout(timer);

    if (!resp.ok) {
      console.warn(`[SERP] Serper HTTP ${resp.status}, bỏ qua bước soi đối thủ.`);
      return null;
    }

    const data = await resp.json();
    return {
      source: 'serper',
      topResults: (data.organic || []).slice(0, 5).map((r) => ({
        position: r.position,
        title: r.title,
        snippet: r.snippet,
      })),
      peopleAlsoAsk: (data.peopleAlsoAsk || []).slice(0, 5).map((q) => q.question).filter(Boolean),
      relatedSearches: (data.relatedSearches || []).slice(0, 6).map((r) => r.query).filter(Boolean),
    };
  } catch (err) {
    clearTimeout(timer);
    console.warn(`[SERP] Không gọi được Serper (${err.message}), chuyển sang Google Suggest.`);
    return null;
  }
}

/**
 * Lấy dữ liệu thực tế từ Google Search trước khi DeepSeek viết bài:
 * - Nếu có SERPER_API_KEY: lấy Top 5 đối thủ + People Also Ask + Related Searches.
 * - Nếu chưa có SERPER_API_KEY: lấy miễn phí Google Suggest Việt Nam.
 */
export async function fetchSerpInsights(keyword) {
  const serper = await fetchSerperSearch(keyword);
  if (serper) return serper;

  const suggestions = await fetchGoogleSuggest(keyword);
  if (suggestions.length === 0) return null;

  return {
    source: 'google_suggest',
    topResults: [],
    peopleAlsoAsk: [],
    relatedSearches: suggestions,
  };
}
