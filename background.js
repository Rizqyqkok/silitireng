// background.js — service worker
// Semua call ke 9Router lewat sini, bukan dari content script,
// karena content script kena CSP punya x.com.
// 9Router = self-hosted AI gateway (localhost:20128 atau VPS kamu sendiri),
// OpenAI-compatible API, routing ke 40+ provider gratis/murah.

async function handleCall(payload) {
  const { tweetText, author, apiKey, model, baseUrl, systemPrompt } = payload;

  if (!apiKey) {
    throw new Error('9Router API key belum diset. Klik icon Silitireng di toolbar Chrome.');
  }
  if (!baseUrl) {
    throw new Error('9Router base URL belum diset.');
  }

  const endpoint = `${baseUrl.replace(/\/+$/, '')}/chat/completions`;

  let res;
  try {
    res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [
          { role: 'system', content: systemPrompt },
          { role: 'user', content: `Author: ${author}\nTweet: ${tweetText}` },
        ],
        temperature: 0.9,
      }),
    });
  } catch (e) {
    throw new Error(
      `Gagal connect ke 9Router di ${baseUrl}. Pastikan 9Router jalan (npm install -g 9router && 9router) atau VPS-nya reachable.`
    );
  }

  const json = await res.json();

  if (json.error) {
    throw new Error(json.error.message || '9Router API error');
  }

  let content = json.choices?.[0]?.message?.content?.trim() || '';
  content = content.replace(/^```json\s*/i, '').replace(/```$/, '').trim();

  let parsed;
  try {
    parsed = JSON.parse(content);
  } catch (e) {
    throw new Error('Gagal parse response AI (bukan JSON valid).');
  }

  if (!parsed.category || !Array.isArray(parsed.replies)) {
    throw new Error('Format response AI tidak sesuai.');
  }

  return parsed;
}

chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (msg.type === 'CALL_9ROUTER') {
    handleCall(msg.payload)
      .then((data) => sendResponse({ ok: true, data }))
      .catch((err) => sendResponse({ ok: false, error: err.message }));
    return true; // keep channel open for async sendResponse
  }
});
