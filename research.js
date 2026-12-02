import { demoRecords, isStale, publicRecords, searchRecords } from './archive.mjs';
import { createWorkbook } from './workbook.mjs';

export const researchCopy = {
  zh: {
    historyTitle: '历史资料', historySubtitle: '按舰名、日期或来源查询公开报道。历史查询同时更新地图。',
    historyKind: '资料类型', publicOnly: '已核验公开资料', demoOnly: '演示记录',
    keyword: '舰名、舷号、区域或来源', from: '事件起始日期', to: '事件结束日期', clear: '清除查询',
    matches: (count) => `找到 ${count} 条记录`, invalidRange: '起始日期须早于或等于结束日期。',
    noPublic: '暂未收录符合发布时滞的已核验公开资料。', noMatches: '没有符合查询条件的记录。',
    delayNote: (days) => `公开记录须经过核验，且事件结束和报道发布均已满 ${days} 天才会展示。`,
    event: '事件', eventDate: '事件发生日期', eventEndDate: '事件结束日期', reportDate: '原始报道发布日期',
    region: '概略区域', original: '原始报道', sourceName: '来源', verification: '核验状态', verifiedAt: '核实日期',
    attemptedAt: '尝试核实日期', reference: '原始来源链接', sourceUrl: '来源网址',
    pending: '待核实', verified: '已核实', demoRecord: '演示', missing: '未知', notApplicable: '不适用',
    serviceStatus: '正式服役记录', rosterStatus: '当前正式现役总数', rosterChecked: '现役名录核实日期',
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
    profileScope: '名录和字段的有效范围以各自标注的来源日期为准。当前完整正式名录待核实。',
    affiliation: '行政隶属', affiliationSource: '行政隶属来源',
    regionScope: '演示记录只用于展示，无原始报道。', showOnMap: '在地图查看',
    datedRoster: '名录来源日期', rosterReview: '档案名录核验日期', rosterSource: '查看名录原文',
    demoExport: '导出演示 Excel', demoHistorySubtitle: '演示记录仅用于展示交互。'
  },
  en: {
    historyTitle: 'Historical records', historySubtitle: 'Search public reports by ship, date or source. The map follows these results.',
    historyKind: 'Record type', publicOnly: 'Verified public records', demoOnly: 'Demo records',
    keyword: 'Ship, hull number, region or source', from: 'Event start date', to: 'Event end date', clear: 'Clear search',
    matches: (count) => `${count} records found`, invalidRange: 'The start date must be on or before the end date.',
    noPublic: 'No verified public records meet the publication delay yet.', noMatches: 'No records match your search.',
    delayNote: (days) => `Public records require verification and a delay of at least ${days} days after both the event and the report.`,
    event: 'Event', eventDate: 'Event date', eventEndDate: 'Event end date', reportDate: 'Original publication date',
    region: 'Broad region', original: 'Original report', sourceName: 'Source', verification: 'Verification', verifiedAt: 'Verified on',
    attemptedAt: 'Verification attempted on', reference: 'Original source URL', sourceUrl: 'Source website',
    pending: 'Pending verification', verified: 'Verified', demoRecord: 'Demo', missing: 'Unknown', notApplicable: 'Not applicable',
    serviceStatus: 'Commissioned service record', rosterStatus: 'Current active carrier count', rosterChecked: 'Roster verified on',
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
    profileScope: 'Roster and field coverage apply as of the cited source dates. The full current roster remains pending verification.',
    affiliation: 'Administrative affiliation', affiliationSource: 'Administrative affiliation source',
    regionScope: 'Illustrative records have no original reports.', showOnMap: 'Show on map',
    datedRoster: 'Roster source date', rosterReview: 'Dated roster verified on', rosterSource: 'Open roster source',
    demoExport: 'Export demo Excel', demoHistorySubtitle: 'Demonstration records illustrate the interface.'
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
  const verificationRows = Object.entries(fields).filter(([key]) => key !== 'serviceStatus').map(([key, label]) => {
    const field = ship.fields[key];
    const links = field.sourceUrls.map(secureUrl).filter(Boolean).map((url) => `
      <a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(url.hostname)}</a>`).join(' ');
    const freshnessDate = key === 'homePort' ? field.asOf ?? field.verifiedAt : field.verifiedAt;
    const freshness = isStale(freshnessDate, freshnessDays) ? ` · ${t('fieldStale')}` : '';
    return `<li><strong>${t(label)}</strong><span>${t(field.state)} · ${t('profileVerifiedAt')} ${field.verifiedAt ? time(field.verifiedAt) : t('noVerifiedDate')}${freshness}</span>
      <span>${t('attemptedAt')} ${field.attemptedAt ? time(field.attemptedAt) : t('missing')}</span>
      ${field.state === 'verified' ? `<span>${t('sourceAsOf')} ${field.asOf ? time(field.asOf) : t('missing')}</span>` : ''}
      <span>${t(field.state === 'verified' ? 'reference' : 'candidate')} ${links}</span>
      ${field.evidenceNote ? `<span>${escapeHtml(field.evidenceNote)}</span>` : ''}</li>`;
  }).join('');
  return `<details class="evidence"><summary>${t('evidence')}</summary><ul>${verificationRows}</ul></details>`;
}

export function createResearch({ archive, history, catalogue, log, archiveStatus, regions, demoMode, ships, profileShips, filteredHistory, hasRegion, onHistoryResults }, { t, escapeHtml, time }) {
  const select = (selector) => document.querySelector(selector);
  const form = select('#history-filters');
  const sources = new Map((catalogue?.sources ?? []).map((source) => [source.id, source]));
  const shipsByHull = new Map(profileShips.map((ship) => [ship.hull, ship]));
  let language = 'zh';

  const localized = (value) => value?.[language] ?? t('missing');
  const stateLabel = (state) => t(state === 'demo' ? 'demoRecord' : state);
  const dateCell = (date, missing = 'missing') => date ? time(date) : t(missing);
  const link = (value, label) => {
    const url = secureUrl(value);
    return url ? `<a href="${escapeHtml(url.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)}</a>` : t('missing');
  };
  const published = () => publicRecords(history);
  const demos = regions ? demoRecords(regions) : null;

  function renderRoster() {
    if (!archive) return;
    const roster = archive.currentRoster;
    const baseline = archive.verifiedRoster;
    const references = (roster.referenceNotes ?? []).map((note) => `<li>${time(note.date)} · ${link(note.url, localized(note.label))}</li>`).join('');
    select('#roster-alert').innerHTML = demoMode
      ? `<span>${t('regionScope')}</span>`
      : `<div class="roster-dates">
        <span>${t('datedRoster')} <strong>${time(baseline.asOf)}</strong></span>
        <span>${t('rosterReview')} <strong>${time(baseline.verifiedAt)}</strong></span>
        <span>${t('databaseUpdatedAt')} <strong>${dateCell(archiveStatus?.databaseUpdatedAt.slice(0, 10), 'unavailable')}</strong></span>
        ${link(baseline.sourceUrl, t('rosterSource'))}
      </div>
      <div class="roster-scope">
        <span>${t('rosterStatus')} <strong>${roster.count ?? t('pending')}</strong></span>
        <span>${t('lastAttempt')} ${dateCell(roster.attemptedAt)}</span>
        ${references ? `<details class="roster-evidence"><summary>${t('rosterEvidence')}</summary><ul>${references}</ul></details>` : ''}
      </div>`;
    select('#roster-alert').hidden = false;
  }

  function renderHistory() {
    const { query, from, to } = form.elements;
    const available = demoMode ? demos !== null : history !== null;
    const records = available ? demoMode ? demos : filteredHistory() : [];
    const invalid = from.value && to.value && from.value > to.value;
    const visible = invalid ? [] : searchRecords(records, { query: query.value, from: from.value, to: to.value }, sources, shipsByHull);
    const rows = visible.map((record) => {
      const source = sources.get(record.sourceId);
      return `<tr>
        <td><strong>${escapeHtml(localized(record.title))}</strong>${record.hull ? `<span class="table-secondary"><button class="table-link" type="button" data-filter-hull="${escapeHtml(record.hull)}">${escapeHtml(record.hull)}</button> · ${t(record.activityType) ?? t('missing')}</span>` : ''}</td>
        <td>${escapeHtml(localized(record.region))}${hasRegion(record) ? `<span class="table-secondary"><button class="table-link" type="button" data-history-record="${escapeHtml(record.id)}">${t('showOnMap')}</button></span>` : ''}</td>
        <td>${dateCell(record.eventDate)}${record.eventEndDate ? ` – ${dateCell(record.eventEndDate)}` : ''}</td>
        <td>${dateCell(record.reportDate, demoMode ? 'notApplicable' : 'missing')}</td>
        <td>${source ? escapeHtml(localized(source.name)) : t(demoMode ? 'notApplicable' : 'missing')}
          ${record.originalUrl ? `<span class="table-secondary">${link(record.originalUrl, t('original'))}</span>` : ''}</td>
        <td>${stateLabel(record.verification.state)}${record.verification.verifiedAt ? `<span class="table-secondary">${time(record.verification.verifiedAt)}</span>` : ''}</td>
      </tr>`;
    }).join('');
    select('#history-count').textContent = !available ? t('unavailable') : invalid ? t('invalidRange') : t('matches')(visible.length);
    select('#history-note').textContent = demoMode ? t('regionScope') : t('delayNote')(history?.minimumDelayDays ?? 90);
    const emptyKey = !available ? 'unavailable' : invalid ? 'invalidRange' : records.length || demoMode ? 'noMatches' : 'noPublic';
    onHistoryResults(visible);
    select('#history-rows').innerHTML = rows || `<tr><td class="history-empty" colspan="6">${t(emptyKey)}</td></tr>`;
  }

  function renderLog() {
    const cloud = archiveStatus?.lastSuccessfulRun;
    const localTimestamp = (iso) => {
      const formatted = new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en', {
        dateStyle: 'medium', timeStyle: 'medium', timeZone: 'Asia/Shanghai', hour12: false
      }).format(new Date(iso));
      return `<time datetime="${escapeHtml(iso)}">${escapeHtml(formatted)} (UTC+8)</time>`;
    };
    select('#archive-dates').innerHTML = `
      <div><dt>${t('databaseUpdatedAt')}</dt><dd>${archiveStatus ? localTimestamp(archiveStatus.databaseUpdatedAt) : t('unavailable')}</dd></div>
      <div><dt>${t('lastCloudRun')}</dt><dd>${cloud ? localTimestamp(cloud.finishedAt) + ' ' + link(cloud.url, t('openCloudRun')) : t(archiveStatus ? 'noCloudRun' : 'unavailable')}</dd></div>`;
    select('#update-entries').innerHTML = [...(log?.entries ?? [])].sort((a, b) => b.date.localeCompare(a.date)).map((entry) => `
      <li><div class="log-meta">${time(entry.date)} <span>${t(entry.type === 'verification' ? 'updateVerification' : 'updateData')}</span>
        <span class="verification-chip" data-log-state="${escapeHtml(entry.state)}">${t(entry.state)}</span></div>
        <p>${escapeHtml(localized(entry.summary))}</p>
        ${entry.sourceIds.length ? `<a href="#sources">${t('sourcesTitle')}</a>` : ''}
      </li>`).join('') || (log ? '' : `<li>${t('unavailable')}</li>`);
    select('#source-list').innerHTML = (catalogue?.sources ?? []).map((source) => `
      <article class="source-card"><div><h4>${escapeHtml(localized(source.name))}</h4>
        <span class="verification-chip">${source.access === 'proxyDenied' ? t('proxyDenied')(source.proxyStatus) : `${t(source.access)} ${source.httpStatus ?? ''}`}</span></div>
        <p>${t('sourceChecked')} ${dateCell(source.checkedAt)}</p>
        <p>${escapeHtml(localized(source.nextStep))}</p>
        <p class="source-links">${link(source.url, t('openSource'))}
          ${source.endpoints.map((endpoint) => link(endpoint.url, `${localized(endpoint.label)} (${endpoint.httpStatus ?? '–'})`)).join(' ')}</p></article>`
    ).join('') || (catalogue ? '' : `<p>${t('unavailable')}</p>`);
  }

  function sheetData() {
    const maybe = (value) => value ?? t('missing');
    const names = ['profileSheet', 'evidenceSheet', 'historicalSheet', 'scopeSheet'];
    const historyHeader = ['event', 'hull', 'activityKind', 'region', 'eventDate', 'eventEndDate', 'reportDate', 'sourceName', 'reference', 'verification', 'verifiedAt', 'affiliation', 'affiliationSource'];
    const historyRows = (records) => records.map((record) => [
      localized(record.title), maybe(record.hull), t(record.activityType) ?? t('missing'), localized(record.region), record.eventDate, record.eventEndDate ?? '',
      record.reportDate ?? (record.verification.state === 'demo' ? t('notApplicable') : t('missing')),
      sources.has(record.sourceId) ? localized(sources.get(record.sourceId).name) : t(demoMode ? 'notApplicable' : 'missing'),
      record.originalUrl ?? '', stateLabel(record.verification.state), record.verification.verifiedAt ?? '',
      localized(record.administrativeAffiliation), record.administrativeAffiliation?.sourceUrl ?? ''
    ]);
    if (demoMode) return [{ name: t('demoSheet'), rows: [historyHeader.map(t), ...historyRows(demos)] }];
    const profileRows = ships.map(({ fields: data }) => [
      maybe(data.hull.value),
      data.nameZh.state === 'verified' ? data.nameZh.value : `${maybe(data.nameZh.value)} (${t('pending')})`,
      maybe(data.nameEn.value), data.class.value ? t(data.class.value) : t('missing'),
      data.homePort.state === 'verified' ? localized(data.homePort.value) : t('pending'),
      maybe(data.commissioned.value), data.serviceStatus.value ? localized(data.serviceStatus.value) : t('pending'), data.serviceStatus.asOf ?? '', archive.verifiedRoster.asOf
    ]);
    const evidenceRows = ships.flatMap(({ hull: id, fields: data }) => Object.entries(fields).map(([key, label]) => {
      const field = data[key];
      const value = typeof field.value === 'object' && field.value !== null ? localized(field.value) : field.value;
      return [id, t(label), value == null ? t('pending') : key === 'class' ? t(value) : value,
        stateLabel(field.state), field.verifiedAt ?? '', field.attemptedAt ?? '', field.asOf ?? '', field.sourceUrls.join('\n')];
    }));
    const rows = [
      [['hull', 'nameZh', 'nameEn', 'class', 'homePort', 'commissioned', 'serviceStatus', 'sourceAsOf', 'archiveDate'].map(t), ...profileRows],
      [['hull', 'field', 'fieldValue', 'verification', 'profileVerifiedAt', 'attemptedAt', 'sourceAsOf', 'reference'].map(t), ...evidenceRows],
      [historyHeader.map(t), ...historyRows(published())],
      [[t('field'), t('fieldValue')], [t('scope'), t('profileScope')], [t('archiveDate'), archive.verifiedRoster.asOf],
        [t('rosterSource'), archive.verifiedRoster.sourceUrl], [t('rosterReview'), archive.verifiedRoster.verifiedAt], [t('rosterStatus'), archive.currentRoster.count ?? t('pending')],
        [t('rosterChecked'), archive.currentRoster.verifiedAt ?? t('noVerifiedDate')], [t('lastAttempt'), archive.currentRoster.attemptedAt],
        [t('publicOnly'), t('delayNote')(history.minimumDelayDays)],
        [t('databaseUpdatedAt'), archiveStatus?.databaseUpdatedAt ?? t('unavailable')],
        [t('lastCloudRun'), archiveStatus?.lastSuccessfulRun?.finishedAt ?? t(archiveStatus ? 'noCloudRun' : 'unavailable')]]
    ];
    return names.map((name, i) => ({ name: t(name), rows: rows[i] }));
  }

  function download() {
    const message = select('#export-message');
    try {
      const workbook = createWorkbook(sheetData());
      const file = new Blob([workbook], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      const url = URL.createObjectURL(file);
      const anchor = Object.assign(document.createElement('a'), { href: url, download: demoMode ? 'carrier-tracker-demo.xlsx' : 'carrier-tracker-research.xlsx' });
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
  select('#export-research').disabled = demoMode ? demos === null : !archive || !history;

  return {
    refreshHistory: renderHistory,
    render(currentLanguage) {
      language = currentLanguage;
      select('#export-message').textContent = '';
      select('#export-research').querySelector('[data-i18n]').textContent = t(demoMode ? 'demoExport' : 'export');
      select('[data-i18n="historySubtitle"]').textContent = t(demoMode ? 'demoHistorySubtitle' : 'historySubtitle');
      renderRoster();
      renderHistory();
      renderLog();
    }
  };
}
