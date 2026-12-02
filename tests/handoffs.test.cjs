const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const template = require('../templates/data-import.json');
const readUtf8 = (file) => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('the dated pending-checklist snapshot has a consistent row count', () => {
  const markdown = readUtf8('docs/pending-verification.md');
  const count = Number(markdown.match(/共 (\d+) 项。/)[1]);
  assert.equal(markdown.split('\n').filter((line) => /^\| (名录|CVN-\d+) /.test(line)).length, count);
});

test('Excel and JSON import templates use the same keys and stay pending', async () => {
  const { strFromU8, unzipSync } = await import('../assets/fflate/index.mjs');
  const parts = unzipSync(fs.readFileSync(path.resolve(__dirname, '../templates/data-import.xlsx')));
  for (const [index, records] of [[1, template.profileUpdates], [2, template.historyRecords], [4, template.rosterUpdates]]) {
    const sheet = strFromU8(parts[`xl/worksheets/sheet${index}.xml`]);
    const firstRow = sheet.match(/<row r="1">(.*?)<\/row>/)[1];
    const keys = [...firstRow.matchAll(/<t xml:space="preserve">([^<]*)<\/t>/g)].map((match) => match[1]);
    assert.deepEqual(keys, Object.keys(records[0]));
    assert.equal(records[0].reviewState, 'pending');
    assert.equal(records[0].checkedOn, null);
  }
});
