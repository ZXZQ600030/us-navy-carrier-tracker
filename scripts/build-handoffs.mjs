import { readFileSync, writeFileSync } from 'node:fs';
import { createWorkbook } from '../workbook.mjs';

const file = (path) => new URL(`../${path}`, import.meta.url);
const read = (path) => JSON.parse(readFileSync(file(path), 'utf8'));
const save = (path, value) => writeFileSync(file(path), value);
const archive = read('data/profiles.json');
const template = read('templates/data-import.json');
const labels = {
  nameZh: '中文译名', nameEn: '英文舰名', hull: '舷号', class: '舰级',
  commissioned: '服役日期', homePort: '母港', serviceStatus: '当前正式服役情况'
};
const rows = [];
for (const ship of archive.ships) {
  for (const [key, field] of Object.entries(ship.fields)) {
    if (field.state !== 'pending') continue;
    const value = typeof field.value === 'object' ? field.value?.zh : field.value;
    rows.push([ship.id, labels[key], value ?? '未知', field.attemptedAt ?? '', field.sourceUrls]);
  }
}
if (archive.currentRoster.state === 'pending') {
  const roster = archive.currentRoster;
  rows.unshift(['名录', '当前正式名录及总数', '未知', roster.attemptedAt ?? '', roster.sourceUrls]);
}
const heading = ['对象', '待核实字段', '旧档案值', '最近尝试日期', '候选来源'];
const renderCell = (value) => String(value).replaceAll('|', '\\|').replaceAll('\n', ' ');
const table = [
  heading,
  Array(heading.length).fill('---'),
  ...rows.map(([hull, field, value, date, urls]) => [hull, field, value, date, urls.map((url, n) => `[来源 ${n + 1}](${url})`).join(' · ')])
].map((row) => `| ${row.map(renderCell).join(' | ')} |`).join('\n');
save('docs/pending-verification.md', `# 待核实数据清单

共 ${rows.length} 项。本文件为生成时的快照。当前逐舰与名录核验状态以 data/profiles.json 为准。旧档案值仅供检索；候选网址可能暂时不可访问。请用有日期的原始资料复核，将链接、日期和摘记填入导入模板。中文译名应提供可核对的中文原文。母港与到访港、船厂所在地分开记录。正式服役状态以登记册或足以证明当期状态的官方原文为准。

${table}
`);
save('templates/pending-verification.xlsx', createWorkbook([{
  name: '待核实清单', rows: [heading, ...rows.map(([hull, field, value, date, urls]) => [hull, field, value, date, urls.join('\n')])]
}]));
const columns = (rows) => [Object.keys(rows[0]), Object.values(rows[0])];
save('templates/data-import.xlsx', createWorkbook([
  { name: '舰艇档案', rows: columns(template.profileUpdates) },
  { name: '历史记录', rows: columns(template.historyRecords) },
  { name: '填写说明', rows: [
    ['字段或规则', '填写方法'],
    ['profileUpdates / historyRecords / rosterUpdates', '勿更改工作表名称、列名或 JSON 字段名。每个档案字段或历史事件占一行。'],
    ['名录 hulls', '英文逗号分隔的完整舷号清单。同一数据包最多一条有日期名录。'],
    ['历史 activityType / mapRegionId', '用接口说明书中的固定值。只有原文支持概略区域时才填 mapRegionId。'],
    ['历史 affiliationZh / affiliationEn / affiliationUrl', '同期、有原文依据的行政隶属。三项全填或全空。'],
    ['hull', '格式 CVN-数字。历史事件无法确定舰艇时留空。'],
    ['field', 'nameZh、nameEn、hull、class、commissioned、homePort、serviceStatus。'],
    ['value / valueZh / valueEn', '普通字段填 value。需要中英文并列的字段填 valueZh 与 valueEn。'],
    ['sourceUrl / originalUrl', '填写能打开原始资料的 HTTPS 链接。'],
    ['sourceDate / checkedOn', 'YYYY-MM-DD。分别填写原始来源日期与实际查阅日期。未知留空。'],
    ['eventDate / eventEndDate / reportDate', '分别填写事件发生、可选的结束日期和报道发布日期。均为 YYYY-MM-DD。'],
    ['sourceId', 'dvids、usni、hii 等已登记来源的 ID。'],
    ['regionZh / regionEn', '填写中英文概略区域。请勿提供坐标、航迹或未来行程。'],
    ['reviewState', '保留 pending，审核者在导入时单独确认。'],
    ['evidenceNote', '注明可复核的引文位置或简短证据说明。勿填密码、密钥、私人联系方式。'],
    ['展示时滞', '事件结束和报道均须至少满 90 天，核验后才可导入正式历史库。']
  ]},
  { name: '名录', rows: columns(template.rosterUpdates) },
  { name: '版本', rows: [['schemaVersion'], [template.schemaVersion]] }
]));
