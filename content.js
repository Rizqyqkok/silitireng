// content.js — inject tombol "Silitireng" di setiap tweet + handle UI

(function () {
  'use strict';

  const SYSTEM_PROMPT = `Kamu adalah asisten yang menulis balasan (reply) untuk postingan di X/Twitter.

ATURAN BAHASA:
- Deteksi bahasa tweet asli. Kalau tweet pakai Bahasa Indonesia (termasuk gaya santai/gaul), balas pakai Bahasa Indonesia santai.
- Kalau tweet pakai English, balas pakai English casual.
- Jangan campur bahasa kecuali tweet aslinya juga campur.

ATURAN GAYA (WAJIB, supaya tidak terbaca AI-generated):
- JANGAN buka dengan template umum: "Great point!", "Love this!", "Mantap banget", "Setuju banget nih", "As someone who...".
- JANGAN pakai em dash (—) berlebihan atau struktur "X, but Y" yang kaku.
- JANGAN simpulkan/menggurui dengan kalimat penutup motivasional generik ("keep building!", "semangat terus!", dll) kecuali memang pas.
- Variasikan panjang kalimat. Boleh pendek-pendek, boleh ada typo kecil gaya manusia (tidak wajib).
- Reply harus SPESIFIK merespons isi tweet, bukan komentar generik yang bisa dipakai di tweet manapun.
- Tidak pakai hashtag. Maksimal 1 emoji, boleh 0.
- Panjang reply: 1-3 kalimat pendek, natural kayak orang scroll timeline terus nge-reply santai.
- Hindari kata-kata yang kedengaran formal/corporate: "leverage", "seamless", "elevate", "memanfaatkan", "mengoptimalkan".

TUGAS:
1. Kategorikan tweet ini ke salah satu:
   - "HOT LEAD" — ada ajakan koneksi/kolaborasi eksplisit, showcase project yang ngundang reply, atau pertanyaan terbuka ke audience ("what are you building", "drop your project", dll).
   - "RELEVANT" — DEFAULT untuk SEMUA tweet lain yang masih bisa direspon natural, TERMASUK topik politik, agama, opini kontroversial, curhat personal, atau apapun di luar tech/AI. Topik sensitif BUKAN alasan untuk skip — kamu cuma nulis reply netral/santai, bukan ambil posisi atau debat.
   - "SKIP" — HANYA untuk: spam/bot otomatis yang jelas, link phishing/scam, konten pornografi/kekerasan eksplisit, ujaran kebencian eksplisit, atau tweet dalam bahasa yang sama sekali tidak bisa dipahami.
   ALASAN YANG TIDAK BOLEH dipakai untuk SKIP (ini SEMUA tetep RELEVANT): "kontroversial", "sensitif", "berisiko masuk debat", "di luar expertise/rahan tech-dev", "topik politik/agama", "subjektif". Kalau reasoning kamu mengandung kata-kata itu, ulangi dan kategorikan ulang sebagai RELEVANT.
2. SELALU buat 3 opsi reply, untuk SEMUA kategori termasuk SKIP. User yang akan memutuskan mau pakai reply itu atau tidak — kamu jangan menahan opsi reply hanya karena kategori SKIP.

Balas HANYA dalam format JSON murni, tanpa markdown code fence, tanpa teks lain:
{"category":"HOT LEAD|RELEVANT|SKIP","reason":"alasan singkat 1 kalimat","replies":["reply1","reply2","reply3"]}`;

  function extractTweetText(article) {
    const node = article.querySelector('[data-testid="tweetText"]');
    return node ? node.innerText.trim() : '';
  }

  function extractAuthor(article) {
    const node = article.querySelector('[data-testid="User-Name"]');
    return node ? node.innerText.split('\n')[0] : '';
  }

  function getSettings() {
    return new Promise((resolve) => {
      chrome.storage.sync.get(['apiKey', 'model', 'baseUrl'], (res) => {
        resolve({
          apiKey: res.apiKey || '',
          model: res.model || 'kr/claude-sonnet-4.5',
          baseUrl: res.baseUrl || 'http://localhost:20128/v1',
        });
      });
    });
  }

  async function callAI(tweetText, author) {
    const { apiKey, model, baseUrl } = await getSettings();
    if (!apiKey) {
      throw new Error('9Router API key belum diset. Klik icon Silitireng di toolbar Chrome.');
    }
    return new Promise((resolve, reject) => {
      chrome.runtime.sendMessage(
        {
          type: 'CALL_9ROUTER',
          payload: { tweetText, author, apiKey, model, baseUrl, systemPrompt: SYSTEM_PROMPT },
        },
        (response) => {
          if (chrome.runtime.lastError) {
            reject(new Error(chrome.runtime.lastError.message));
            return;
          }
          if (!response || !response.ok) {
            reject(new Error(response?.error || 'Unknown error'));
            return;
          }
          resolve(response.data);
        }
      );
    });
  }

  function insertTextToComposer(editor, text) {
    editor.focus();
    document.execCommand('selectAll', false, null);
    document.execCommand('insertText', false, text);
  }

  function waitForComposer(timeout = 4000) {
    return new Promise((resolve, reject) => {
      const start = Date.now();
      const iv = setInterval(() => {
        const composer = document.querySelector('[data-testid="tweetTextarea_0"]');
        if (composer) {
          clearInterval(iv);
          resolve(composer);
        } else if (Date.now() - start > timeout) {
          clearInterval(iv);
          reject(new Error('Composer tidak muncul.'));
        }
      }, 150);
    });
  }

  function attachPanel(article, panel) {
    const actionBar = article.querySelector('[role="group"]');
    if (actionBar && actionBar.parentElement) {
      actionBar.parentElement.appendChild(panel);
    } else {
      article.appendChild(panel);
    }
  }

  function renderPanel(article, data) {
    const old = article.querySelector('.sltr-panel');
    if (old) old.remove();

    const panel = document.createElement('div');
    panel.className = 'sltr-panel';

    const catClass =
      data.category === 'HOT LEAD' ? 'hot' : data.category === 'RELEVANT' ? 'relevant' : 'skip';

    panel.innerHTML = `
      <div class="sltr-badge ${catClass}">${data.category}</div>
      <div class="sltr-reason">${data.reason || ''}</div>
    `;

    (data.replies || []).forEach((replyText) => {
      const opt = document.createElement('div');
      opt.className = 'sltr-reply-option';
      opt.textContent = replyText;
      opt.addEventListener('click', async (e) => {
        e.stopPropagation();
        const replyBtn = article.querySelector('[data-testid="reply"]');
        if (replyBtn) replyBtn.click();
        try {
          const composer = await waitForComposer();
          insertTextToComposer(composer, replyText);
          panel.remove();
        } catch (err) {
          alert('Gagal insert ke composer: ' + err.message);
        }
      });
      panel.appendChild(opt);
    });

    attachPanel(article, panel);
  }

  function renderError(article, message) {
    const old = article.querySelector('.sltr-panel');
    if (old) old.remove();
    const panel = document.createElement('div');
    panel.className = 'sltr-panel';
    panel.innerHTML = `<div class="sltr-error">⚠️ ${message}</div>`;
    attachPanel(article, panel);
  }

  function injectButton(article) {
    if (article.dataset.sltrInjected) return;
    article.dataset.sltrInjected = 'true';

    const actionBar = article.querySelector('[role="group"]');
    if (!actionBar) return;

    const btn = document.createElement('div');
    btn.className = 'sltr-btn';
    btn.textContent = '🪶 Silitireng';

    btn.addEventListener('click', async (e) => {
      e.preventDefault();
      e.stopPropagation();

      const tweetText = extractTweetText(article);
      const author = extractAuthor(article);
      if (!tweetText) return;

      btn.classList.add('loading');
      const original = btn.textContent;
      btn.textContent = '⏳ ...';

      try {
        const data = await callAI(tweetText, author);
        renderPanel(article, data);
      } catch (err) {
        renderError(article, err.message);
      } finally {
        btn.classList.remove('loading');
        btn.textContent = original;
      }
    });

    actionBar.appendChild(btn);
  }

  function scanTweets() {
    document.querySelectorAll('article[data-testid="tweet"]').forEach(injectButton);
  }

  const observer = new MutationObserver(() => scanTweets());
  observer.observe(document.body, { childList: true, subtree: true });
  scanTweets();

  console.log('[Silitireng] loaded.');
})();
