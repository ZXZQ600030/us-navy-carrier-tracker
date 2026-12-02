const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const profiles = require('../data/profiles.json');
const template = require('../templates/data-import.json');
const readUtf8 = (file) => fs.readFileSync(path.resolve(__dirname, '..', file), 'utf8');

test('pending checklist follows the profile and roster verification states', () => {
  const pending = profiles.ships.reduce((sum, ship) =>
    sum + Object.values(ship.fields).filter((field) => field.state === 'pending').length, 0);
  const count = pending + Number(profiles.currentRoster.state === 'pending');
  const markdown = readUtf8('docs/pending-verification.md');
  assert.ok(markdown.includes(`共 ${count} 项。`));
  assert.equal(markdown.split('\n').filter((line) => /^\| (名录|CVN-\d+) /.test(line)).length, count);
});

test('Excel and JSON import templates use the same keys and stay pending', async () => {
  const { strFromU8, unzipSync } = await import('../assets/fflate/index.mjs');
  const parts = unzipSync(fs.readFileSync(path.resolve(__dirname, '../templates/data-import.xlsx')));
  for (const [index, records] of [template.profileUpdates, template.historyRecords].entries()) {
    const sheet = strFromU8(parts[`xl/worksheets/sheet${index + 1}.xml`]);
    const firstRow = sheet.match(/<row r="1">(.*?)<\/row>/)[1];
    const keys = [...firstRow.matchAll(/<t xml:space="preserve">([^<]*)<\/t>/g)].map((match) => match[1]);
    assert.deepEqual(keys, Object.keys(records[0]));
    assert.equal(records[0].reviewState, 'pending');
    assert.equal(records[0].checkedOn, null);
  }
});
