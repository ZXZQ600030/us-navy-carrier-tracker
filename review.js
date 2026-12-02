'use strict';

const input = document.getElementById('review-file');
const message = document.getElementById('review-message');
const form = document.getElementById('review-form');
const choice = document.getElementById('review-choice');
const confirmation = document.getElementById('review-confirm');
const downloadButton = document.getElementById('review-download');
const details = document.getElementById('review-details');
const original = document.getElementById('review-source');
const hosts = new Map([['dvids', 'www.dvidshub.net'], ['usni', 'news.usni.org']]);
let candidates = [];

function acceptable(item) {
  const record = item?.record;
  if (!/^[0-9a-f]{64}$/.test(item?.digest ?? '') || record?.verification?.state !== 'pending') return false;
  const values = [record.title?.zh, record.title?.en, record.region?.zh, record.eventDate, record.reportDate];
  if (values.some((value) => typeof value !== 'string' || !value.trim())) return false;
  try {
    const url = new URL(record.originalUrl);
    return url.protocol === 'https:' && url.host === hosts.get(record.sourceId) &&
      !url.username && !url.password;
  } catch {
    return false;
  }
}

function updateChoice() {
  const { record } = candidates[Number(choice.value)];
  details.replaceChildren();
  const dates = record.eventEndDate ? `${record.eventDate} 至 ${record.eventEndDate}` : record.eventDate;
  for (const [name, value] of [
    ['中文标题', record.title.zh], ['原文标题', record.title.en], ['舷号', record.hull ?? '未知'],
    ['概略区域', record.region.zh], ['事件日期', dates], ['报道发布日期', record.reportDate], ['来源', record.sourceId]
  ]) {
    const label = document.createElement('dt');
    const content = document.createElement('dd');
    label.textContent = name;
    content.textContent = value;
    details.append(label, content);
  }
  original.href = record.originalUrl;
  confirmation.checked = false;
  downloadButton.disabled = true;
}

function saveRequest(request) {
  const file = new Blob([JSON.stringify({ schemaVersion: 1, ...request }, null, 2) + '\n'], { type: 'application/json' });
  const url = URL.createObjectURL(file);
  const anchor = Object.assign(document.createElement('a'), { href: url, download: 'review.json' });
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

input.addEventListener('change', async () => {
  const file = input.files[0];
  candidates = [];
  form.hidden = true;
  message.textContent = '';
  if (!file) return;
  try {
    if (file.size > 500_000) throw new Error();
    const packet = JSON.parse(await file.text());
    if (input.files[0] !== file) return;
    if (packet?.schemaVersion !== 1 || !Array.isArray(packet.candidates) || !packet.candidates.every(acceptable)) {
      throw new Error();
    }
    candidates = packet.candidates;
    if (!candidates.length) {
      message.textContent = '本次归档没有待审核候选。';
      return;
    }
    choice.replaceChildren(...candidates.map((item, i) => new Option(item.record.title.zh, i)));
    updateChoice();
    form.hidden = false;
  } catch {
    if (input.files[0] === file) message.textContent = '无法读取候选。请选择成功运行生成的 candidates.json。';
  }
});

choice.addEventListener('change', updateChoice);
confirmation.addEventListener('change', () => { downloadButton.disabled = !confirmation.checked; });
form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (confirmation.checked) saveRequest({ intent: 'approve', digest: candidates[Number(choice.value)].digest });
});
document.getElementById('rollback-form').addEventListener('submit', (event) => {
  event.preventDefault();
  const ref = document.getElementById('rollback-ref').value.trim().toLowerCase();
  if (/^[0-9a-f]{40}$/.test(ref)) saveRequest({ intent: 'rollback', ref });
});
