import { activityTypes, hasMapEvidence, historicalMarkers, publicRecords, shipMatches, toFleet } from './archive.mjs';
import { createResearch, renderEvidence, researchCopy } from './research.js';
import { loadDataset } from './data-loader.mjs';

const copy = {
  zh: {
    skip: '跳至主要内容', navOverview: '首页', navFleet: '舰队档案', navLabel: '页面导航',
    navHistory: '历史资料',
    demo: '演示数据', title: '美国海军航母监测',
    fleetScale: '基础舰队规模', fleetSize: (count) => `${count} 艘`, 'fleet-config': '基础舰队配置',
    all: '全部', deployed: '部署中', training: '训练中',
    maintenance: '维护中', port: '在港', unknown: '状态未知',
    mapTitle: '全球态势地图',
    mapLabel: '全球历史部署区域演示地图', resetMap: '重置视图', regionTitle: '历史区域示例',
    regionNote: '区域为模拟示意，与具体舰艇无关联。',
    pacific: '太平洋', atlantic: '大西洋', indian: '印度洋', zoomIn: '放大地图', zoomOut: '缩小地图',
    fleetTitle: '舰队档案', filterLabel: '按状态筛选',
    tableTitle: '舰艇汇总表', hull: '舷号', shipName: '舰名', class: '舰级', homePort: '母港',
    commissioned: '服役日期', status: '演示状态', demoDate: '演示状态日期',
    nimitz: '尼米兹级', ford: '杰拉尔德·R·福特级',
    close: '关闭详情',
    detailNote: '正式服役情况与演示状态分开显示。展开逐项记录可查看核实日期和来源。',
    results: (shown, total) => `显示 ${shown} / ${total} 艘`,
    empty: '此状态下暂无舰艇。',
    mapFailed: '地图组件暂不可用。', unavailable: '暂不可用',
    loadNotice: (items) => `部分资料暂不可用（${items}）。可继续查看已加载的内容。`,
    basemap: '地图底图', 'history-regions': '地图区域', profiles: '舰艇档案',
    'public-history': '历史记录', sources: '来源目录',
    'archive-status': '数据库更新时间'
  },
  en: {
    skip: 'Skip to content', navOverview: 'Home', navFleet: 'Fleet', navLabel: 'Page navigation',
    navHistory: 'History',
    demo: 'Demo data', title: 'U.S. Navy Carrier Tracker',
    fleetScale: 'Base fleet size', fleetSize: (count) => `${count} carriers`, 'fleet-config': 'base fleet configuration',
    all: 'All', deployed: 'Deployed', training: 'Training',
    maintenance: 'Maintenance', port: 'In port', unknown: 'Unknown',
    mapTitle: 'Global overview map',
    mapLabel: 'Illustrative world map of historical deployment regions', resetMap: 'Reset view', regionTitle: 'Historical region examples',
    regionNote: 'Regions are simulated and unlinked to individual ships.',
    pacific: 'PACIFIC OCEAN', atlantic: 'ATLANTIC OCEAN', indian: 'INDIAN OCEAN', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
    fleetTitle: 'Fleet profiles', filterLabel: 'Filter by status',
    tableTitle: 'Fleet summary', hull: 'Hull number', shipName: 'Ship name', class: 'Class', homePort: 'Home port',
    commissioned: 'Commissioned', status: 'Demo status', demoDate: 'Demo status date',
    nimitz: 'Nimitz class', ford: 'Gerald R. Ford class',
    close: 'Close details',
    detailNote: 'Commissioning status and demo status are listed separately. Expand the field records for sources and verification dates.',
    results: (shown, total) => `Showing ${shown} of ${total} carriers`,
    empty: 'No carriers have this status.',
    mapFailed: 'The map component is unavailable.', unavailable: 'Unavailable',
    loadNotice: (items) => `Some content is unavailable (${items}). Loaded sections remain accessible.`,
    basemap: 'basemap', 'history-regions': 'map regions', profiles: 'ship profiles',
    'public-history': 'historical records', sources: 'source catalogue',
    'archive-status': 'database timestamps'
  }
};

const publicCopy = {
  zh: {
    empty: '没有符合舰名或舷号的档案。', filterShip: '舰名或舷号',
    activityKind: '历史活动类型', mapTitle: '历史活动地图',
    regionTitle: '有历史区域的舰艇',
    regionNote: '图标仅展示最近获批 Work 批次提及舰艇的历史概略区域。',
    affiliation: '公开行政隶属', deploymentPeriod: '已结束部署起止日期',
    noMapRegions: '这些筛选条件下暂无有依据的地图区域。', regionCount: (count) => `${count} 条历史记录`,
    detailNote: '展开可查看逐项资料的核验依据。',
    mapRecordStatus: 'Work 批次地图分组', mappedDeployment: '部署中', noMappedDeployment: '未部署',
    mapStatusNote: '状态仅用于 Work 批次的历史地图分组。', noWorkBatch: '暂无获批的 Work 批次。',
    shipOnMap: '查看该舰历史', translationPending: '中文译名待核实',
    deployment: '已结束部署', maintenance: '历史维护', overhaul: '大修里程碑', exercise: '历史演训',
    ceremony: '历史典礼', portVisit: '历史访问', transition: '历史换舰交接'
  },
  en: {
    empty: 'No carrier profiles match this name or hull number.', filterShip: 'Ship name or hull number',
    activityKind: 'Historical activity type', mapTitle: 'Historical activity map',
    regionTitle: 'Ships with dated regions',
    regionNote: 'Markers show approximate historical regions for ships named in the latest approved Work batch.',
    affiliation: 'Public administrative affiliation', deploymentPeriod: 'Completed deployment dates',
    noMapRegions: 'There are no sourced map regions for these filters.', regionCount: (count) => `${count} historical records`,
    detailNote: 'Expand the evidence for individual fields.',
    mapRecordStatus: 'Work batch map group', mappedDeployment: 'Deployed', noMappedDeployment: 'Not deployed',
    mapStatusNote: 'These statuses group ships on the historical map for the Work batch.', noWorkBatch: 'No approved Work batch yet.',
    shipOnMap: 'View ship history', translationPending: 'Chinese name pending verification',
    deployment: 'Completed deployment', maintenance: 'Historical maintenance', overhaul: 'Overhaul milestone', exercise: 'Historical exercise',
    ceremony: 'Historical ceremony', portVisit: 'Historical port call', transition: 'Historical carrier handover'
  }
};

const icons = {
  ship: '<path d="M3 13h18l-3 5H6l-3-5Zm4 0V9h10v4M12 9V5m0 0h3M3 21c2 0 2-1 4-1s2 1 5 1 3-1 5-1 2 1 4 1"/>',
  carrier: '<path d="M2 11h20l-3.5 6H5.5L2 11Zm4.5 0v-2h10m-3 0V6H17v3M3 20h18"/>',
  target: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16m-4-6v4M8 4v4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
  area: '<rect x="5" y="6" width="14" height="12" rx="3" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="1.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-8v.1"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16m-16 5h16M10 10v9"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>'
};

const statuses = ['all', 'deployed', 'training', 'maintenance', 'port', 'unknown'];
const select = (selector) => document.querySelector(selector);
const dialog = select('#ship-dialog');
const mapElement = select('#map');
const resetMap = select('#reset-map');
const centerLongitude = 162;
const displayLongitudes = [centerLongitude - 180, centerLongitude + 180];

const demoMode = new URLSearchParams(location.search).get('mode') === 'demo';
let allHistory;
let regionCatalogue = {};
let historySources = new Map();
let fleetConfig;
let archiveStatus;
let workMapHulls;
let basemap;
let language = 'zh';
let activeFilter = 'all';
let activeActivity = 'all';
let activeShip;
let fleetData;
let research;
let map;
const failedDatasets = new Set();
let mapFailed = false;
const mapItems = new Map();

const t = (key) => (!demoMode ? publicCopy[language][key] : undefined) ??
  copy[language][key] ?? researchCopy[language][key] ?? publicCopy[language][key];
const shipMatchesFilter = (ship) => shipMatches(ship, select('#ship-filter').value);
const matchingShips = () => (fleetData?.fleet ?? []).filter(shipMatchesFilter);
const filteredHistory = () => {
  const hulls = new Set((fleetData?.profiles ?? []).filter(shipMatchesFilter).map(({ hull }) => hull));
  const kind = select('#activity-filter').value;
  const query = select('#ship-filter').value.trim().toLowerCase();
  return (allHistory ?? []).filter((record) => (!query || hulls.has(record.hull) || record.hull?.toLowerCase().includes(query)) &&
    (kind === 'all' || record.activityType === kind));
};
const otherLanguage = () => language === 'zh' ? 'en' : 'zh';
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

function escapeHtml(value) {
  const characters = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return String(value).replace(/[&<>"']/g, (character) => characters[character]);
}

function time(date) {
  return date ? `<time datetime="${escapeHtml(date)}">${escapeHtml(date)}</time>` : t('missing');
}

function statusPill(status) {
  return `<span class="status-pill tone-${status}"><span class="signal"></span>${t(status)}</span>`;
}

function renderOverview() {
  select('#fleet-scale').textContent = fleetConfig ? t('fleetSize')(fleetConfig.hulls.length) : '—';
  const updated = select('#overview-updated');
  if (!archiveStatus) {
    updated.textContent = '—';
    return;
  }
  const value = document.createElement('time');
  value.dateTime = archiveStatus.databaseUpdatedAt;
  value.textContent = new Intl.DateTimeFormat(language === 'zh' ? 'zh-CN' : 'en', {
    dateStyle: 'medium', timeZone: 'Asia/Shanghai'
  }).format(new Date(value.dateTime));
  updated.replaceChildren(value);
}

function renderFilters() {
  if (!demoMode || !fleetData) return;
  select('#filters').innerHTML = statuses.map((status) => `
    <button type="button" data-filter="${status}" class="filter tone-${status}" aria-pressed="${status === activeFilter}">
      ${status === 'all' ? '' : '<span class="signal"></span>'}${t(status)}
    </button>`).join('');
}

function renderFleet() {
  const ships = matchingShips().filter((ship) => !demoMode || activeFilter === 'all' || ship.demoStatus === activeFilter);
  const emptyText = t(fleetData && (demoMode || fleetConfig) ? 'empty' : 'unavailable');
  select('.fleet-toolbar').hidden = !demoMode && !select('#ship-filter').value.trim();
  select('#result-count').textContent = fleetData ? t('results')(ships.length, fleetData.fleet.length) : '';
  select('#fleet-cards').innerHTML = ships.map((ship) => `
    <article class="ship-card">
      <button type="button" class="card-button" data-ship="${escapeHtml(ship.hull)}" aria-haspopup="dialog">
        <span class="card-top"><span class="hull">${escapeHtml(ship.hull)}</span>${demoMode ? statusPill(ship.demoStatus) : ''}</span>
        <span class="ship-name">${shipName(ship, language)}</span>
        <span class="ship-second-name" lang="${otherLanguage()}">${shipName(ship, otherLanguage())}</span>
        <span class="card-bottom"><span>${t(ship.class) ?? t('missing')} · ${portCell(ship)}</span><span class="card-arrow">${icon('chevron')}</span></span>
      </button>
    </article>`).join('') || `<p class="empty">${emptyText}</p>`;
  select('#fleet-rows').innerHTML = ships.map((ship) => `
    <tr>
      <td class="hull">${escapeHtml(ship.hull)}</td>
      <td><button type="button" class="table-link" data-ship="${escapeHtml(ship.hull)}" aria-haspopup="dialog">${shipName(ship, language)}</button>
        <span class="table-secondary" lang="${otherLanguage()}">${shipName(ship, otherLanguage())}</span></td>
      <td>${t(ship.class) ?? t('missing')}</td><td>${portCell(ship)}</td>
      <td>${time(ship.commissioned)}</td>
    </tr>`).join('') || `<tr><td colspan="5">${emptyText}</td></tr>`;
}

function shipName(ship, locale) {
  return escapeHtml(ship.name[locale] ?? t('missing'));
}

function portCell(ship) {
  return escapeHtml(ship.fields.homePort.state === 'verified' ? ship.homePort?.[language] ?? t('missing') : t('pending'));
}

function canMapShip(hull) {
  return workMapHulls?.has(hull) && fleetConfig?.hulls.includes(hull);
}

function shipMapStatus(hull) {
  if (!workMapHulls) return null;
  if (!workMapHulls.has(hull)) return 'noMappedDeployment';
  if (!allHistory || failedDatasets.has('history-regions') || failedDatasets.has('sources')) return 'unavailable';
  return allHistory.some((record) => record.hull === hull && hasMapEvidence(record, regionCatalogue, historySources))
    ? 'mappedDeployment' : 'pending';
}

function renderDetail(ship) {
  const mapStatus = demoMode ? null : shipMapStatus(ship.hull);
  const particulars = [
    ['class', t(ship.class) ?? t('missing')], ['homePort', portCell(ship)],
    ['commissioned', time(ship.commissioned)],
    ...(demoMode ? [['status', statusPill(ship.demoStatus)], ['demoDate', time(fleetData.demoStatusDate)]] : [])
  ];
  if (mapStatus) particulars.push(['mapRecordStatus', t(mapStatus)]);
  select('#ship-detail').innerHTML = `
    <div class="hull">${escapeHtml(ship.hull)}</div>
    <h2 id="detail-title">${shipName(ship, language)}</h2>
    <p class="ship-second-name" lang="${otherLanguage()}">${shipName(ship, otherLanguage())}</p>
    <dl class="detail-list">
      ${particulars.map(([key, value]) => `<div><dt>${t(key)}</dt><dd>${value}</dd></div>`).join('')}
    </dl>
    ${mapStatus ? `<p class="detail-note">${t('mapStatusNote')}</p>` : ''}
    <p class="detail-note">${t('detailNote')}</p>
    ${!demoMode && ship.fields.nameZh.state === 'pending' ? `<p class="detail-note">${t('translationPending')}</p>` : ''}
    ${mapStatus === 'mappedDeployment' ? `<button class="control" type="button" data-filter-hull="${escapeHtml(ship.hull)}">${t('shipOnMap')}</button>` : ''}
    ${renderEvidence(ship, fleetData.freshnessDays, { t, escapeHtml, time })}`;
}

function formatPeriod(period) {
  return period.split('/').join(' – ');
}

function displayedMapItems() {
  if (demoMode) return fleetData?.regions.map((region) => ({ id: region.id, region })) ?? [];
  const records = filteredHistory().filter(({ hull }) => canMapShip(hull));
  return historicalMarkers(records, regionCatalogue, historySources)
    .map((record) => ({ id: record.hull, region: regionCatalogue[record.mapRegionId], record }));
}

function reportLink(url, label) {
  return /^https:\/\//.test(url ?? '') ? `<a href="${escapeHtml(url)}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>` : t('missing');
}

function mapRecordDetails({ record, region }) {
  if (!record) return `<h2 id="detail-title">${escapeHtml(region.name[language])}</h2><p>${formatPeriod(region.period)}</p>`;
  const ship = fleetData?.profiles.find((entry) => entry.hull === record.hull);
  const affiliation = record.administrativeAffiliation;
  const source = historySources.get(record.sourceId);
  const details = [
    ['mapRecordStatus', t('mappedDeployment')],
    ['region', escapeHtml(region.name[language])],
    ['activityKind', t(record.activityType) ?? t('missing')],
    ...(record.activityType === 'deployment' && record.eventEndDate ? [
      ['deploymentPeriod', `${time(record.eventDate)} – ${time(record.eventEndDate)}`]
    ] : []),
    ...(affiliation?.[language] ? [
      ['affiliation', `${escapeHtml(affiliation[language])} · ${reportLink(affiliation.sourceUrl, t('reference'))}`]
    ] : []),
    ['eventDate', time(record.eventDate)],
    ['reportDate', time(record.reportDate)],
    ['sourceName', reportLink(record.originalUrl, source.name[language])]
  ];
  const names = ship ? `${shipName(ship, language)}<span lang="${otherLanguage()}">${shipName(ship, otherLanguage())}</span>` : t('missing');
  return `<article class="map-record">
    <span class="hull">${escapeHtml(record.hull)}</span>
    <h2 id="detail-title">${names}</h2>
    <dl>${details.map(([key, value]) => `<div><dt>${t(key)}</dt><dd>${value}</dd></div>`).join('')}</dl>
  </article>`;
}

function renderMapList(items) {
  select('#regions').innerHTML = items.map(({ id, region, record }) => {
    const ship = fleetData?.profiles.find((entry) => entry.hull === id);
    return `<button class="region-button" type="button" data-map-item="${escapeHtml(id)}">
      <span class="region-symbol">${icon(record ? 'carrier' : 'area')}</span>
      <span><strong>${escapeHtml(record ? id : region.name[language])}</strong>
        <small>${escapeHtml(record ? ship?.name[language] ?? record.title[language] : formatPeriod(region.period))}</small></span>
      <span class="region-chevron">${icon('chevron')}</span>
    </button>`;
  }).join('') || `<p class="map-empty">${t(
    (demoMode ? ['demo'] : ['public-history', 'history-regions', 'sources', 'archive-status', 'fleet-config'])
      .some((key) => failedDatasets.has(key)) ? 'unavailable' : !demoMode && !workMapHulls ? 'noWorkBatch' : 'noMapRegions'
  )}</p>`;
}

function openMapItem(item, trigger) {
  if (!item) return;
  activeShip = trigger;
  select('#ship-detail').innerHTML = mapRecordDetails(item);
  dialog.showModal();
}

function resetView() {
  const compact = map.getSize().x < 600;
  const bounds = compact
    ? [[-61, centerLongitude - 172], [76, centerLongitude + 172]]
    : [[-59, centerLongitude - 178], [75, centerLongitude + 178]];
  map.fitBounds(bounds, { animate: false, padding: [6, 8] });
}

function drawGraticule() {
  const style = { color: '#264055', weight: 1, opacity: 0.62, interactive: false };
  const west = -30;
  const east = 360;
  for (let longitude = west; longitude <= east; longitude += 30) {
    L.polyline([[-75, longitude], [82, longitude]], style).addTo(map);
  }
  for (let latitude = -60; latitude <= 75; latitude += 15) {
    L.polyline([[latitude, west], [latitude, east]], style).addTo(map);
  }
}

function initializeMap(basemap) {
  map = L.map(mapElement, {
    crs: L.CRS.EPSG4326, preferCanvas: true, minZoom: -1.25, maxZoom: 4.5, zoomSnap: 0, zoomDelta: 0.5,
    maxBounds: [[-85, centerLongitude - 210], [85, centerLongitude + 210]],
    maxBoundsViscosity: 0.7, scrollWheelZoom: false, zoomControl: false
  });
  L.control.zoom({ position: 'bottomleft' }).addTo(map);
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a> · <a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  resetView();
  drawGraticule();
  // Draw adjacent copies so land split at the date line meets in the center of the map.
  for (const offset of basemap ? [0, 360] : []) {
    const coordsToLatLng = ([longitude, latitude]) => L.latLng(latitude, longitude + offset);
    L.geoJSON(basemap.land, {
      coordsToLatLng, interactive: false, style: { color: '#3c556d', weight: 0.8, fillColor: '#22384e', fillOpacity: 1 }
    }).addTo(map);
    L.geoJSON(basemap.borders, {
      coordsToLatLng, interactive: false, style: { color: '#455f77', weight: 0.55, opacity: 0.72 }
    }).addTo(map);
  }
  resetMap.disabled = false;
  map.on('resize', resetView);
}

function refreshMap() {
  const items = displayedMapItems();
  const offsets = new Map();
  for (const { marker } of mapItems.values()) marker?.remove();
  mapItems.clear();
  for (const item of items) {
    const { id, region, record } = item;
    if (map) {
      const [[south, west], [north, east]] = region.bounds;
      const position = [(south + north) / 2, L.Util.wrapNum((west + east) / 2, displayLongitudes)];
      const key = record?.mapRegionId ?? id;
      const offset = offsets.get(key) ?? 0;
      offsets.set(key, offset + 1);
      const label = record ? id : region.name[language];
      const symbol = L.divIcon({
        className: 'carrier-marker',
        html: `<span>${icon(record ? 'carrier' : 'area')}${escapeHtml(label)}</span>`,
        iconSize: [70, 27], iconAnchor: [35, 14 - offset * 30]
      });
      item.marker = L.marker(position, { icon: symbol, title: label }).addTo(map);
      item.marker.on('click', () => openMapItem(item, item.marker.getElement()));
    }
    mapItems.set(id, item);
  }
  renderMapList(items);
}

function translateMap() {
  if (!map) return;
  const zoomIn = mapElement.querySelector('.leaflet-control-zoom-in');
  const zoomOut = mapElement.querySelector('.leaflet-control-zoom-out');
  for (const [control, key] of [[zoomIn, 'zoomIn'], [zoomOut, 'zoomOut']]) {
    control.title = t(key);
    control.setAttribute('aria-label', t(key));
  }
}

function renderErrors() {
  const error = select('#load-error');
  const missing = [...failedDatasets].map((name) => t(name));
  error.hidden = !missing.length && !mapFailed;
  error.textContent = [missing.length ? t('loadNotice')(missing.join(language === 'zh' ? '、' : ', ')) : '',
    mapFailed ? t('mapFailed') : ''].filter(Boolean).join(' ');
  select('#map-load-error').hidden = !mapFailed;
}

function renderLanguage() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((element) => {
    element.textContent = t(element.dataset.i18n);
  });
  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  });
  select('.primary-nav').setAttribute('aria-label', t('navLabel'));
  select('#filters').hidden = !demoMode;
  select('#filters').setAttribute('aria-label', t('filterLabel'));
  mapElement.setAttribute('aria-label', t('mapLabel'));
  renderErrors();
  select('#activity-filter').innerHTML = ['all', ...activityTypes].map((kind) =>
    `<option value="${kind}" ${kind === activeActivity ? 'selected' : ''}>${t(kind)}</option>`).join('');
  select('#ship-options').innerHTML = (fleetData?.fleet ?? []).map((ship) =>
    `<option value="${escapeHtml(ship.hull)}">${escapeHtml(ship.name[language] ?? '')}</option>`).join('');
  renderOverview();
  renderFilters();
  renderFleet();
  refreshMap();
  research?.render(language);
  translateMap();
}

document.querySelectorAll('[data-icon]').forEach((element) => {
  element.innerHTML = icon(element.dataset.icon);
});

select('.languages').addEventListener('click', (event) => {
  const button = event.target.closest('[data-lang]');
  if (!button || language === button.dataset.lang) return;
  language = button.dataset.lang;
  renderLanguage();
});

select('#filters').addEventListener('click', (event) => {
  const button = event.target.closest('[data-filter]');
  if (!button || activeFilter === button.dataset.filter) return;
  activeFilter = button.dataset.filter;
  select('#filters').querySelectorAll('[data-filter]').forEach((filter) => {
    filter.setAttribute('aria-pressed', String(filter === button));
  });
  renderFleet();
});

select('#fleet').addEventListener('click', (event) => {
  const button = event.target.closest('[data-ship]');
  if (!button) return;
  activeShip = button;
  renderDetail(fleetData.fleet.find((ship) => ship.hull === button.dataset.ship));
  dialog.showModal();
});

select('#close-detail').addEventListener('click', () => dialog.close());

dialog.addEventListener('close', () => {
  activeShip?.focus({ preventScroll: true });
  activeShip = undefined;
});

select('#regions').addEventListener('click', (event) => {
  const button = event.target.closest('[data-map-item]');
  if (button) openMapItem(mapItems.get(button.dataset.mapItem), button);
});

function applyPublicFilters() {
  if (demoMode) return;
  activeActivity = select('#activity-filter').value;
  renderFleet();
  refreshMap();
  research?.refreshHistory();
}

select('#ship-filter').addEventListener('input', applyPublicFilters);
select('#activity-filter').addEventListener('change', applyPublicFilters);
select('#map-filters').addEventListener('submit', (event) => event.preventDefault());
select('#clear-map-filters').addEventListener('click', () => {
  select('#map-filters').reset();
  applyPublicFilters();
});
document.addEventListener('click', (event) => {
  const filter = event.target.closest('[data-filter-hull]');
  const historyButton = event.target.closest('[data-history-record]');
  if (filter && !demoMode) {
    if (dialog.open) dialog.close();
    select('#ship-filter').value = filter.dataset.filterHull;
    select('#activity-filter').value = 'all';
    applyPublicFilters();
    showMap();
  }
  if (historyButton && !demoMode) {
    const record = allHistory?.find(({ id }) => id === historyButton.dataset.historyRecord);
    if (!record || !canMapShip(record.hull) || !hasMapEvidence(record, regionCatalogue, historySources)) return;
    showMap();
    openMapItem({ record, region: regionCatalogue[record.mapRegionId] }, select('#ship-filter'));
  }
});

select('#demo-badge').hidden = !demoMode;
select('#map-filters').hidden = demoMode;
document.documentElement.classList.toggle('demo-mode', demoMode);

resetMap.addEventListener('click', resetView);

function showMap() {
  if (location.hash === '#history') {
    location.hash = '#historical-map';
    updateNavigation();
  }
  select('#historical-map').scrollIntoView();
}

function updateNavigation() {
  const section = location.hash;
  const historyView = section === '#history';
  const returningHome = select('#historical-map').hidden && !historyView;
  for (const selector of ['#overview', '#historical-map', '#fleet']) select(selector).hidden = historyView;
  select('#history').hidden = !historyView;

  if (returningHome) {
    map?.invalidateSize();
    ensureMap();
  }
  if (historyView || returningHome) (document.getElementById(section.slice(1)) ?? select('#main')).scrollIntoView();

  const current = ['#fleet', '#history'].includes(section) ? section : '#overview';
  select('.primary-nav').querySelectorAll('a').forEach((link) => {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

function ensureMap() {
  if (map || mapFailed || basemap === undefined || select('#historical-map').hidden) return;
  try {
    if (typeof L === 'undefined') throw new Error('Leaflet script did not load');
    initializeMap(basemap);
    refreshMap();
    translateMap();
  } catch (error) {
    console.error(error);
    map?.remove();
    map = undefined;
    mapItems.clear();
    resetMap.disabled = true;
    mapFailed = true;
    renderErrors();
    refreshMap();
  }
}

window.addEventListener('hashchange', updateNavigation);
updateNavigation();

async function initialize() {
  // The standalone build defines this lexical constant in the same script as the app.
  const embedded = typeof carrierPreviewData === 'undefined' ? null : carrierPreviewData;
  const names = ['profiles', 'fleet-config', 'public-history', 'sources', 'archive-status', 'history-regions', 'basemap'];
  if (demoMode) names.push('demo');
  const data = Object.fromEntries(await Promise.all(names.map(async (name) => {
    try {
      return [name, await loadDataset(name, { embedded })];
    } catch (error) {
      console.error(error);
      failedDatasets.add(name);
      return [name, null];
    }
  })));

  const { profiles: archive, 'public-history': history, sources: catalogue, demo } = data;
  regionCatalogue = data['history-regions'] ?? {};
  historySources = new Map((catalogue?.sources ?? []).map((source) => [source.id, source]));
  allHistory = history ? publicRecords(history) : undefined;
  fleetConfig = data['fleet-config'];
  archiveStatus = data['archive-status'];
  workMapHulls = archiveStatus?.latestWorkBatch ? new Set(archiveStatus.latestWorkBatch.hulls) : undefined;
  fleetData = archive && (!demoMode || demo) ? toFleet(archive, demo, fleetConfig) : undefined;
  research = createResearch({
    archive, history, catalogue, archiveStatus, fleetConfig,
    regions: demo?.regions, demoMode, ships: fleetData?.fleet ?? [], profileShips: fleetData?.profiles ?? [], filteredHistory,
    hasRegion: (record) => canMapShip(record.hull) && hasMapEvidence(record, regionCatalogue, historySources)
  }, { t, escapeHtml, time });

  basemap = data.basemap;
  ensureMap();
  renderLanguage();
}

initialize();
