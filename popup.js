const baseUrlInput = document.getElementById('baseUrl');
const apiKeyInput = document.getElementById('apiKey');
const modelInput = document.getElementById('model');
const saveBtn = document.getElementById('saveBtn');
const status = document.getElementById('status');

chrome.storage.sync.get(['apiKey', 'model', 'baseUrl'], (res) => {
  baseUrlInput.value = res.baseUrl || 'http://localhost:20128/v1';
  if (res.apiKey) apiKeyInput.value = res.apiKey;
  modelInput.value = res.model || 'kr/claude-sonnet-4.5';
});

saveBtn.addEventListener('click', () => {
  const baseUrl = baseUrlInput.value.trim() || 'http://localhost:20128/v1';
  const apiKey = apiKeyInput.value.trim();
  const model = modelInput.value.trim() || 'kr/claude-sonnet-4.5';

  if (!apiKey) {
    status.textContent = 'API key wajib diisi.';
    status.className = 'status err';
    return;
  }

  chrome.storage.sync.set({ baseUrl, apiKey, model }, () => {
    status.textContent = '✓ Tersimpan';
    status.className = 'status ok';
    setTimeout(() => {
      status.textContent = '';
      status.className = 'status';
    }, 2000);
  });
});
