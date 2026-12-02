const assert = require('node:assert/strict');
const test = require('node:test');

test('Excel workbook links its sheets and writes bilingual cells as text', async () => {
  const { createWorkbook } = await import('../workbook.mjs');
  const { strFromU8, unzipSync } = await import('../assets/fflate/index.mjs');
  const parts = unzipSync(createWorkbook([
    { name: '舰艇档案', rows: [['字段', '值'], ['示例 & 来源', '=2+2']] },
    { name: 'Public records', rows: [['Title']] }
  ]));
  const read = (path) => strFromU8(parts[path]);
  assert.match(read('[Content_Types].xml'), /sheet2\.xml/);
  assert.match(read('_rels/.rels'), /Target="xl\/workbook\.xml"/);
  assert.match(read('xl/_rels/workbook.xml.rels'), /Target="worksheets\/sheet2\.xml"/);
  assert.match(read('xl/workbook.xml'), /name="舰艇档案".*name="Public records"/);
  const sheet = read('xl/worksheets/sheet1.xml');
  assert.match(sheet, /ref="A1:B2"/);
  assert.match(sheet, /示例 &amp; 来源/);
  assert.match(sheet, /t="inlineStr"><is><t xml:space="preserve">=2\+2<\/t>/);
  assert.doesNotMatch(sheet, /<f>/);
});
