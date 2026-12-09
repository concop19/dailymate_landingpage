import { getDeepSeekConfig } from './env.mjs';

function stripJsonFences(text) {
  const trimmed = String(text || '').trim();
  if (trimmed.startsWith('```')) {
    return trimmed.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/, '').trim();
  }
  return trimmed;
}

/**
 * Gọi DeepSeek Chat Completions API ở chế độ JSON nghiêm ngặt, có retry tự động.
 */
export async function callDeepSeekJson({ systemPrompt, userPrompt, temperature = 0.45, maxTokens = 6500 }) {
  const { apiKey, baseUrl, model } = getDeepSeekConfig();
  if (!apiKey) {
    throw new Error(
      'Thiếu DEEPSEEK_API_KEY. Hãy đặt biến môi trường DEEPSEEK_API_KEY (trong .env ở local hoặc GitHub Actions Secrets).'
    );
  }

  const endpoint = `${baseUrl}/chat/completions`;
  const maxAttempts = 3;
  let lastError = null;

  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 90_000);

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${apiKey}`,
        },
        body: JSON.stringify({
          model,
          temperature,
          max_tokens: maxTokens,
          response_format: { type: 'json_object' },
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
        }),
        signal: controller.signal,
      });

      clearTimeout(timer);

      if (!response.ok) {
        const errBody = await response.text().catch(() => '');
        const retriable = response.status === 429 || response.status >= 500;
        const msg = `DeepSeek API HTTP ${response.status}: ${errBody.slice(0, 300)}`;
        if (retriable && attempt < maxAttempts) {
          const waitMs = attempt * 3000;
          console.warn(`[DeepSeek] Lần ${attempt} lỗi tạm thời (${response.status}), thử lại sau ${waitMs}ms...`);
          await new Promise((r) => setTimeout(r, waitMs));
          continue;
        }
        throw new Error(msg);
      }

      const payload = await response.json();
      const rawContent = payload?.choices?.[0]?.message?.content;
      if (!rawContent) {
        throw new Error('DeepSeek API trả về content rỗng.');
      }

      const parsed = JSON.parse(stripJsonFences(rawContent));
      return {
        data: parsed,
        usage: payload.usage || null,
        model: payload.model || model,
      };
    } catch (err) {
      clearTimeout(timer);
      lastError = err;
      if (attempt < maxAttempts) {
        const waitMs = attempt * 2500;
        console.warn(`[DeepSeek] Lần ${attempt} thất bại (${err.message}), thử lại sau ${waitMs}ms...`);
        await new Promise((r) => setTimeout(r, waitMs));
      }
    }
  }

  throw lastError || new Error('Không thể gọi DeepSeek API.');
}
