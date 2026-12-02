import { demoRecords, isStale, publicRecords, searchRecords } from './archive.mjs';
import { createWorkbook } from './workbook.mjs';

export const researchCopy = {
  zh: {
    historyTitle: '历史资料', historySubtitle: '查询经过核验且已归档的公开报道，或切换到演示记录。',
    historyKind: '资料类型', publicOnly: '已核验公开资料', demoOnly: '演示记录',
    keyword: '舰名、舷号、区域或来源', from: '事件起始日期', to: '事件结束日期', clear: '清除查询',
    matches: (count) => `找到 ${count} 条记录`, invalidRange: '起始日期须早于或等于结束日期。',
    noPublic: '暂未收录符合发布时滞的已核验公开资料。', noMatches: '没有符合查询条件的记录。',
    delayNote: (days) => `公开记录须经过核验，且事件结束和报道发布均已满 ${days} 天才会展示。`,
    event: '事件', eventDate: '事件发生日期', eventEndDate: '事件结束日期', reportDate: '原始报道发布日期',
    region: '概略区域', original: '原始报道', sourceName: '来源', verification: '核验状态', verifiedAt: '核实日期',
    attemptedAt: '尝试核实日期', reference: '原始来源链接', sourceUrl: '来源网址',
    pending: '待核实', verified: '已核实', demoRecord: '演示', missing: '未知', notApplicable: '不适用',
    serviceStatus: '当前正式服役情况', rosterStatus: '当前正式现役总数', rosterChecked: '现役名录核实日期',
    snapshotSource: '查看历史快照来源', lastAttempt: '最近一次尝试核实', noVerifiedDate: '尚未核实',
    stale: '快照已过期', fieldStale: '资料已过期', rosterUnconfirmed: '当前正式现役名录待核实',
    sourceAsOf: '来源日期', rosterEvidence: '查看历史名录与预服役佐证', profileVerifiedAt: '舰艇档案核实日期',
    evidence: '逐项来源与核验记录', field: '资料字段', fieldValue: '档案值', candidate: '候选核验来源',
    export: '导出 Excel', exportSuccess: 'Excel 已生成。', exportError: '未能生成 Excel，请重试。',
    updatesTitle: '数据更新日志', updatesSubtitle: '数据变更、核验尝试及所用来源。',
    databaseUpdatedAt: '数据库最近更新时间', lastCloudRun: '云端任务最近成功运行时间',
    noCloudRun: '尚未归档成功运行记录', openCloudRun: '查看运行记录',
    updateData: '数据整理', updateVerification: '来源核验', completed: '已完成', blocked: '未能核验',
    sourcesTitle: '公开来源与访问情况', sourceChecked: '访问检查日期', openSource: '打开网站',
    proxyDenied: (status) => `云代理 ${status}`, accessible: '可访问', limited: '受限', researchFailed: '历史资料或更新日志加载失败。',
    historicalSheet: '已核验公开记录', demoSheet: '演示记录', profileSheet: '舰艇档案', evidenceSheet: '字段核验', scopeSheet: '数据说明',
    archiveDate: '历史名录日期', nameZh: '中文舰名', nameEn: '英文舰名', scope: '数据口径',
    profileScope: '档案以历史快照为底，已核验字段以逐项来源日期为准。当前正式名录仍待核实。',
    regionScope: '演示记录只用于展示，无原始报道。'
  },
  en: {
    historyTitle: 'Historical records', historySubtitle: 'Search verified public reports or view demonstration records.',
    historyKind: 'Record type', publicOnly: 'Verified public records', demoOnly: 'Demo records',
    keyword: 'Ship, hull number, region or source', from: 'Event start date', to: 'Event end date', clear: 'Clear search',
    matches: (count) => `${count} records found`, invalidRange: 'The start date must be on or before the end date.',
    noPublic: 'No verified public records meet the publication delay yet.', noMatches: 'No records match your search.',
    delayNote: (days) => `Public records require verification and a delay of at least ${days} days after both the event and the report.`,
    event: 'Event', eventDate: 'Event date', eventEndDate: 'Event end date', reportDate: 'Original publication date',
    region: 'Broad region', original: 'Original report', sourceName: 'Source', verification: 'Verification', verifiedAt: 'Verified on',
    attemptedAt: 'Verification attempted on', reference: 'Original source URL', sourceUrl: 'Source website',
    pending: 'Pending verification', verified: 'Verified', demoRecord: 'Demo', missing: 'Unknown', notApplicable: 'Not applicable',
    serviceStatus: 'Current commissioning status', rosterStatus: 'Current active carrier count', rosterChecked: 'Roster verified on',
    snapshotSource: 'View historical snapshot source', lastAttempt: 'Latest verification attempt', noVerifiedDate: 'Unverified',
    stale: 'Snapshot is out of date', fieldStale: 'Evidence is out of date', rosterUnconfirmed: 'The official current roster is pending verification',
    sourceAsOf: 'Source date', rosterEvidence: 'View dated roster and pre-commissioning references', profileVerifiedAt: 'Profile verified on',
    evidence: 'Field sources and verification', field: 'Field', fieldValue: 'Profile value', candidate: 'Candidate source',
    export: 'Export Excel', exportSuccess: 'Excel workbook generated.', exportError: 'Could not generate the workbook. Try again.',
    updatesTitle: 'Data update log', updatesSubtitle: 'Changes, verification attempts, and source references.',
    databaseUpdatedAt: 'Database last updated', lastCloudRun: 'Last successful cloud run',
    noCloudRun: 'No successful run has been archived', openCloudRun: 'View run',
    updateData: 'Data preparation', updateVerification: 'Source verification', completed: 'Completed', blocked: 'Could not verify',
    sourcesTitle: 'Public sources and access', sourceChecked: 'Access checked on', openSource: 'Open website',
    proxyDenied: (status) => `Proxy ${status}`, accessible: 'Accessible', limited: 'Limited', researchFailed: 'Could not load the historical records or update log.',
    historicalSheet: 'Verified public records', demoSheet: 'Demo records', profileSheet: 'Ship profiles', evidenceSheet: 'Field verification', scopeSheet: 'Data notes',
    archiveDate: 'Historical roster date', nameZh: 'Chinese ship name', nameEn: 'English ship name', scope: 'Scope',
    profileScope: 'Profiles start from a historical snapshot. Verified facts apply as of their cited source dates. The official current roster remains pending.',
    regionScope: 'Illustrative records have no original reports.'
  }
};

const fields = { nameZh: 'nameZh', nameEn: 'nameEn', hull: 'hull', class: 'class', commissioned: 'commissioned', homePort: 'homePort', serviceStatus: 'serviceStatus' };

function secureUrl(value) {
  try {
    const url = new URL(value);
    return url.protocol === 'https:' ? url : null;
  } catch {
    return null;
  }
}

export function renderEvidence(ship, freshnessDays, { t, escapeHtml, time }) {
  const verificationRows = Object.entries(fields).map(([key, label]) => {
    const field = ship.fields[key];
    const links = field.sourceUrls.map(secureUrl).filter(Boolean).map((url) => `
      <a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url.hostname)}</a>`).join(' ');
    const freshnessDate = key === 'homePort' ? field.asOf ?? field.verifiedAt : field.verifiedAt;
    const freshness = isStale(freshnessDate, freshnessDays) ? ` · ${t('fieldStale')}` : '';
    return `<li><strong>${t(label)}</strong><span>${t(field.state)} · ${t('profileVerifiedAt')} ${field.verifiedAt ? time(field.verifiedAt) : t('noVerifiedDate')}${freshness}</span>
      <span>${t('attemptedAt')} ${field.attemptedAt ? time(field.attemptedAt) : t('missing')}</span>
      ${field.state === 'verified' ? `<span>${t('sourceAsOf')} ${field.asOf ? time(field.asOf) : t('missing')}</span>` : ''}
      <span>${t(field.state === 'verified' ? 'reference' : 'candidate')} ${links}</span></li>`;
  }).join('');
  return `<details class="evidence"><summary>${t('evidence')}</summary><ul>${verificationRows}</ul></details>`;
}

export function createResearch({ archive, history, catalogue, log, archiveStatus, regions }, { t, escapeHtml, time }) {
  const select = (selector) => document.querySelector(selector);
  const form = select('#history-filters');
  const sources = new Map(catalogue.sources.map((source) => [source.id, source]));
  let language = 'zh';

  const localized = (value) => value?.[language] ?? t('missing');
  const stateLabel = (state) => t(state === 'demo' ? 'demoRecord' : state);
  const dateCell = (date, missing = 'missing') => date ? time(date) : t(missing);
  const link = (value, label) => {
    const url = secureUrl(value);
    return url ? `<a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>` : t('missing');
  };
  const published = () => publicRecords(history);
  const demos = demoRecords(regions);

  function renderRoster() {
    const roster = archive.currentRoster;
    const expired = isStale(archive.snapshotDate, archive.freshnessDays);
    const references = (roster.referenceNotes ?? []).map((note) => `<li>${time(note.date)} · ${link(note.url, localized(note.label))}</li>`).join('');
    select('#roster-alert').innerHTML = `
      <div><strong>${t(roster.state === 'verified' ? 'rosterStatus' : 'rosterUnconfirmed')}</strong>
        ${expired ? `<span class="verification-chip">${t('stale')}</span>` : ''}
        <p>${t('rosterStatus')} ${roster.count ?? t('pending')} · ${t('rosterChecked')} ${dateCell(roster.verifiedAt, 'noVerifiedDate')}
          · ${t('lastAttempt')} ${dateCell(roster.attemptedAt)}</p>
        ${references ? `<details class="roster-evidence"><summary>${t('rosterEvidence')}</summary><ul>${references}</ul></details>` : ''}</div>
      ${link(archive.snapshotSourceUrl, t('snapshotSource'))}`;
    select('#roster-alert').hidden = false;
  }

  function renderHistory() {
    const { dataset, query, from, to } = form.elements;
    const isDemo = dataset.value === 'demo';
    const records = isDemo ? demos : published();
    const invalid = from.value && to.value && from.value > to.value;
    const visible = invalid ? [] : searchRecords(records, { query: query.value, from: from.value, to: to.value }, sources);
    const rows = visible.map((record) => {
      const source = sources.get(record.sourceId);
      return `<tr>
        <td><strong>${escapeHtml(localized(record.title))}</strong>${record.hull ? `<span class="table-secondary">${escapeHtml(record.hull)}</span>` : ''}</td>
        <td>${escapeHtml(localized(record.region))}</td>
        <td>${dateCell(record.eventDate)}${record.eventEndDate ? ` – ${dateCell(record.eventEndDate)}` : ''}</td>
        <td>${dateCell(record.reportDate, isDemo ? 'notApplicable' : 'missing')}</td>
        <td>${source ? escapeHtml(localized(source.name)) : t('notApplicable')}
          ${record.originalUrl ? `<span class="table-secondary">${link(record.originalUrl, t('original'))}</span>` : ''}</td>
        <td>${stateLabel(record.verification.state)}${record.verification.verifiedAt ? `<span class="table-secondary">${time(record.verification.verifiedAt)}</span>` : ''}</td>
      </tr>`;
    }).join('');
    select('#history-count').textContent = invalid ? t('invalidRange') : t('matches')(visible.length);
    select('#history-note').textContent = isDemo ? t('regionScope') : t('delayNote')(history.minimumDelayDays);
    const emptyKey = invalid ? 'invalidRange' : records.length || isDemo ? 'noMatches' : 'noPublic';
    select('#history-rows').innerHTML = rows || `<tr><td class="history-empty" colspan="6">${t(emptyKey)}</td></tr>`;
  }

  function renderLog() {
    const cloud = archiveStatus.lastSuccessfulRun;
    const localTimestamp = (iso) => {
      const formatted = new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en', {
        dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Shanghai', hour12: false
      }).format(new Date(iso));
      return `<time datetime="${escapeHtml(iso)}">${escapeHtml(formatted)} (UTC+8)</time>`;
    };
    select('#archive-dates').innerHTML = `
      <div><dt>${t('databaseUpdatedAt')}</dt><dd>${localTimestamp(archiveStatus.databaseUpdatedAt)}</dd></div>
      <div><dt>${t('lastCloudRun')}</dt><dd>${cloud ? localTimestamp(cloud.finishedAt) + ' ' + link(cloud.url, t('openCloudRun')) : t('noCloudRun')}</dd></div>`;
    select('#update-entries').innerHTML = [...log.entries].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => `
      <li><div class="log-meta">${time(entry.date)} <span>${t(entry.type === 'verification' ? 'updateVerification' : 'updateData')}</span>
        <span class="verification-chip" data-log-state="${escapeHtml(entry.state)}">${t(entry.state)}</span></div>
        <p>${escapeHtml(localized(entry.summary))}</p>
        ${entry.sourceIds.length ? `<a href="#sources">${t('sourcesTitle')}</a>` : ''}
      </li>`).join('');
    select('#source-list').innerHTML = catalogue.sources.map((source) => `
      <article class="source-card"><div><h4>${escapeHtml(localized(source.name))}</h4>
        <span class="verification-chip">${source.access === 'proxyDenied' ? t('proxyDenied')(source.proxyStatus) : `${t(source.access)} ${source.httpStatus ?? ''}`}</span></div>
        <p>${t('sourceChecked')} ${dateCell(source.checkedAt)}</p>
        <p>${escapeHtml(localized(source.nextStep))}</p>
        <p class="source-links">${link(source.url, t('openSource'))}
          ${source.endpoints.map((endpoint) => link(endpoint.url, `${localized(endpoint.label)} (${endpoint.httpStatus ?? '–'})`)).join(' ')}</p></article>`
    ).join('');
  }

  function sheetData() {
    const maybe = (value) => value ?? t('missing');
    const names = ['profileSheet', 'evidenceSheet', 'historicalSheet', 'demoSheet', 'scopeSheet'];
    const historyHeader = ['event', 'hull', 'region', 'eventDate', 'eventEndDate', 'reportDate', 'sourceName', 'reference', 'verification', 'verifiedAt'];
    const historyRows = (records) => records.map((record) => [
      localized(record.title), maybe(record.hull), localized(record.region), record.eventDate, record.eventEndDate ?? '',
      record.reportDate ?? (record.verification.state === 'demo' ? t('notApplicable') : t('missing')),
      sources.has(record.sourceId) ? localized(sources.get(record.sourceId).name) : t('notApplicable'),
      record.originalUrl ?? '', stateLabel(record.verification.state), record.verification.verifiedAt ?? ''
    ]);
    const profileRows = archive.ships.map(({ fields: data }) => [
      maybe(data.hull.value), maybe(data.nameZh.value), maybe(data.nameEn.value),
      data.class.value ? t(data.class.value) : t('missing'), localized(data.homePort.value),
      maybe(data.commissioned.value), data.serviceStatus.value ? localized(data.serviceStatus.value) : t('pending'), archive.snapshotDate
    ]);
    const evidenceRows = archive.ships.flatMap(({ id, fields: data }) => Object.entries(fields).map(([key, label]) => {
      const field = data[key];
      const value = typeof field.value === 'object' && field.value !== null ? localized(field.value) : field.value;
      return [id, t(label), value == null ? t('pending') : key === 'class' ? t(value) : value,
        stateLabel(field.state), field.verifiedAt ?? '', field.attemptedAt ?? '', field.asOf ?? '', field.sourceUrls.join('\n')];
    }));
    const rows = [
      [['hull', 'nameZh', 'nameEn', 'class', 'homePort', 'commissioned', 'serviceStatus', 'archiveDate'].map(t), ...profileRows],
      [['hull', 'field', 'fieldValue', 'verification', 'profileVerifiedAt', 'attemptedAt', 'sourceAsOf', 'reference'].map(t), ...evidenceRows],
      [historyHeader.map(t), ...historyRows(published())],
      [historyHeader.map(t), ...historyRows(demos)],
      [[t('field'), t('fieldValue')], [t('scope'), t('profileScope')], [t('archiveDate'), archive.snapshotDate],
        [t('snapshotSource'), archive.snapshotSourceUrl], [t('rosterStatus'), archive.currentRoster.count ?? t('pending')],
        [t('rosterChecked'), archive.currentRoster.verifiedAt ?? t('noVerifiedDate')], [t('lastAttempt'), archive.currentRoster.attemptedAt],
        [t('publicOnly'), t('delayNote')(history.minimumDelayDays)], [t('demoOnly'), t('regionScope')],
        [t('databaseUpdatedAt'), archiveStatus.databaseUpdatedAt],
        [t('lastCloudRun'), archiveStatus.lastSuccessfulRun?.finishedAt ?? t('noCloudRun')]]
    ];
    return names.map((name, i) => ({ name: t(name), rows: rows[i] }));
  }

  function download() {
    const message = select('#export-message');
    try {
      const workbook = createWorkbook(sheetData());
      const file = new Blob([workbook], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(file);
      const anchor = Object.assign(document.createElement('a'), { href: url, download: 'carrier-tracker-research.xlsx' });
      document.body.append(anchor);
      anchor.click();
      anchor.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1_000);
      message.textContent = t('exportSuccess');
    } catch (error) {
      console.error(error);
      message.textContent = t('exportError');
    }
  }

  form.addEventListener('input', renderHistory);
  form.addEventListener('change', renderHistory);
  form.addEventListener('submit', (event) => event.preventDefault());
  select('#clear-history').addEventListener('click', () => {
    form.elements.query.value = '';
    form.elements.from.value = '';
    form.elements.to.value = '';
    renderHistory();
  });
  select('#export-research').addEventListener('click', download);
  select('#export-research').disabled = false;

  return {
    render(currentLanguage) {
      language = currentLanguage;
      select('#export-message').textContent = '';
      renderRoster();
      renderHistory();
      renderLog();
    }
  };
}
