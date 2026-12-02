import { strToU8, zipSync } from './assets/fflate/index.mjs';

const declaration = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>';
const spreadsheet = 'http://schemas.openxmlformats.org/spreadsheetml/2006/main';
const officeRelationship = 'http://schemas.openxmlformats.org/officeDocument/2006/relationships';
const packageRelationship = 'http://schemas.openxmlformats.org/package/2006/relationships';

function xml(value) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' };
  return String(value ?? '').replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\uFFFE\uFFFF]/g, '')
    .replace(/[&<>"']/g, (character) => entities[character]);
}

function columnName(index) {
  let name = '';
  for (let remainder = index + 1; remainder > 0; remainder = Math.floor((remainder - 1) / 26)) {
    name = String.fromCharCode(65 + (remainder - 1) % 26) + name;
  }
  return name;
}

export function createWorkbook(sheets) {
  const parts = {};
  const add = (path, data) => { parts[path] = strToU8(declaration + data); };
  const worksheetType = 'application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml';
  const overrides = sheets.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="${worksheetType}"/>`).join('');
  add('[Content_Types].xml', `<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${overrides}</Types>`);
  add('_rels/.rels', `<Relationships xmlns="${packageRelationship}"><Relationship Id="rId1" Type="${officeRelationship}/officeDocument" Target="xl/workbook.xml"/></Relationships>`);
  const relationships = sheets.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${officeRelationship}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join('');
  add('xl/_rels/workbook.xml.rels', `<Relationships xmlns="${packageRelationship}">${relationships}</Relationships>`);
  const names = sheets.map(({ name }, i) => `<sheet name="${xml(name)}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join('');
  add('xl/workbook.xml', `<workbook xmlns="${spreadsheet}" xmlns:r="${officeRelationship}"><bookViews><workbookView/></bookViews><sheets>${names}</sheets></workbook>`);
  sheets.forEach(({ rows }, i) => {
    const entries = rows.map((row, rowIndex) => {
      const number = rowIndex + 1;
      const cells = row.map((value, column) => `<c r="${columnName(column)}${number}" t="inlineStr"><is><t xml:space="preserve">${xml(value)}</t></is></c>`).join('');
      return `<row r="${number}">${cells}</row>`;
    }).join('');
    const lastColumn = columnName(rows[0].length - 1);
    add(`xl/worksheets/sheet${i + 1}.xml`, `<worksheet xmlns="${spreadsheet}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols><col min="1" max="${rows[0].length}" width="24" customWidth="1"/></cols><sheetData>${entries}</sheetData><autoFilter ref="A1:${lastColumn}${rows.length}"/></worksheet>`);
  });
  return zipSync(parts);
}
