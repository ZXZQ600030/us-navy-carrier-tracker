import { activityTypes, groupRegions, publicRecords, shipMatches, toFleet } from './archive.mjs';
import { createResearch, renderEvidence, researchCopy } from './research.js';
import { loadDataset } from './data-loader.mjs';

const copy = {
  zh: {
    skip: '跳至主要内容', navOverview: '态势总览', navFleet: '舰队档案', navLabel: '页面导航',
    navHistory: '历史资料', navUpdates: '更新日志',
    demo: '演示数据', title: '美国海军航母监测', subtitle: '查询航母历史档案、公开资料核验情况与部署区域演示。',
    snapshot: '历史名录快照', all: '全部', total: '快照舰艇总数', deployed: '部署中', training: '训练中',
    maintenance: '维护中', port: '在港', unknown: '状态未知', metricLabel: '舰队状态统计（演示）',
    mapTitle: '全球态势地图', mapSubtitle: '仅展示历史时期的概略区域示例。',
    mapLabel: '全球历史部署区域演示地图', resetMap: '重置视图', regionTitle: '历史区域示例',
    regionHint: '选择区域以查看地图。', regionNote: '区域为模拟示意，与具体舰艇无关联。',
    pacific: '太平洋', atlantic: '大西洋', indian: '印度洋', zoomIn: '放大地图', zoomOut: '缩小地图',
    fleetTitle: '舰队档案', fleetSubtitle: '浏览历史舰艇档案。筛选依据为模拟状态。', filterLabel: '按状态筛选',
    tableTitle: '舰艇汇总表', hull: '舷号', shipName: '舰名', class: '舰级', homePort: '母港',
    commissioned: '服役日期', status: '演示状态', recordDate: '资料日期', demoDate: '演示状态日期',
    nimitz: '尼米兹级', ford: '杰拉尔德·R·福特级',
    notesTitle: '数据说明',
    notes: '历史快照是舰艇档案的底稿。已核实字段附来源日期，其余字段及当前正式现役名录显示为待核实。状态筛选和地图区域使用演示数据。',
    nvr: '美国海军舰艇登记册', close: '关闭详情',
    detailNote: '正式服役情况与演示状态分开显示。展开逐项记录可查看核实日期和来源。',
    results: (shown, total) => `显示 ${shown} / ${total} 艘`,
    empty: '此状态下暂无舰艇。',
    mapFailed: '地图组件暂不可用。', unavailable: '暂不可用',
    loadNotice: (items) => `部分资料暂不可用（${items}）。可继续查看已加载的内容。`,
    basemap: '地图底图', 'history-regions': '地图区域', profiles: '舰艇档案',
    'public-history': '历史记录', sources: '来源目录', updates: '更新日志',
    'archive-status': '数据库更新时间'
  },
  en: {
    skip: 'Skip to content', navOverview: 'Overview', navFleet: 'Fleet', navLabel: 'Page navigation',
    navHistory: 'History', navUpdates: 'Updates',
    demo: 'Demo data', title: 'U.S. Navy Carrier Tracker', subtitle: 'Explore historical carrier profiles, source verification, and illustrative deployment regions.',
    snapshot: 'Historical roster', all: 'All', total: 'Ships in snapshot', deployed: 'Deployed', training: 'Training',
    maintenance: 'Maintenance', port: 'In port', unknown: 'Unknown', metricLabel: 'Fleet status counts (demo)',
    mapTitle: 'Global overview map', mapSubtitle: 'Illustrative broad regions for historical periods.',
    mapLabel: 'Illustrative world map of historical deployment regions', resetMap: 'Reset view', regionTitle: 'Historical region examples',
    regionHint: 'Select a region to focus the map.', regionNote: 'Regions are simulated and unlinked to individual ships.',
    pacific: 'PACIFIC OCEAN', atlantic: 'ATLANTIC OCEAN', indian: 'INDIAN OCEAN', zoomIn: 'Zoom in', zoomOut: 'Zoom out',
    fleetTitle: 'Fleet profiles', fleetSubtitle: 'Browse historical profiles. Filters use simulated statuses.', filterLabel: 'Filter by status',
    tableTitle: 'Fleet summary', hull: 'Hull number', shipName: 'Ship name', class: 'Class', homePort: 'Home port',
    commissioned: 'Commissioned', status: 'Demo status', recordDate: 'Profile date', demoDate: 'Demo status date',
    nimitz: 'Nimitz class', ford: 'Gerald R. Ford class',
    notesTitle: 'Data notes',
    notes: 'Profiles start from a historical roster. Verified fields show their source dates. Remaining fields and the official current roster are pending verification. Status filters and map regions use demo data.',
    nvr: 'U.S. Naval Vessel Register', close: 'Close details',
    detailNote: 'Commissioning status and demo status are listed separately. Expand the field records for sources and verification dates.',
    results: (shown, total) => `Showing ${shown} of ${total} carriers`,
    empty: 'No carriers have this status.',
    mapFailed: 'The map component is unavailable.', unavailable: 'Unavailable',
    loadNotice: (items) => `Some content is unavailable (${items}). Loaded sections remain accessible.`,
    basemap: 'basemap', 'history-regions': 'map regions', profiles: 'ship profiles',
    'public-history': 'historical records', sources: 'source catalogue', updates: 'update log',
    'archive-status': 'database timestamps'
  }
};

const publicCopy = {
  zh: {
    subtitle: '查阅有来源的舰艇档案及已结束的公开历史活动。',
    demoMode: '演示模式', researchMode: '返回研究版', rosterTotal: '有日期名录', historyTotal: '核验历史记录',
    metricLabel: '档案与历史资料统计', recordDate: '名录来源日期', empty: '没有符合舰名或舷号的档案。',
    historyCovered: '历史记录覆盖舰艇', portTotal: '有母港来源的档案', filterShip: '舰名或舷号',
    activityKind: '历史活动类型', mapTitle: '历史活动地图',
    mapSubtitle: '已核验且距事件结束和报道发布至少 90 天。', mapLabel: '全球历史活动地图',
    regionTitle: '已核验概略区域', regionHint: '选择区域查看舰艇和原始报道。',
    regionNote: '边界为概略示意。缺少足够区域依据的记录只列入历史表。',
    noMapRegions: '这些筛选条件下暂无有依据的地图区域。', regionCount: (count) => `${count} 条历史记录`,
    notes: '服役档案以逐项来源日期为准。地图和历史活动仅覆盖已结束的公开事件。',
    fleetSubtitle: '逐项查看舰艇来源、日期及核验状态。',
    detailNote: '服役状态适用于所列来源日期。展开可查看每项资料的核验依据。',
    shipOnMap: '查看该舰历史', translationPending: '中文译名待核实',
    deployment: '已结束部署', maintenance: '历史维护', overhaul: '大修里程碑', exercise: '历史演训',
    ceremony: '历史典礼', portVisit: '历史访问', transition: '历史换舰交接'
  },
  en: {
    subtitle: 'Explore sourced carrier profiles and completed public historical activities.',
    demoMode: 'Demo mode', researchMode: 'Back to research', rosterTotal: 'Dated roster', historyTotal: 'Verified historical records',
    metricLabel: 'Profile and history totals', recordDate: 'Roster source date', empty: 'No carrier profiles match this name or hull number.',
    historyCovered: 'Ships with historical records', portTotal: 'Profiles with home port sources', filterShip: 'Ship name or hull number',
    activityKind: 'Historical activity type', mapTitle: 'Historical activity map',
    mapSubtitle: 'Verified records with at least 90 days since event end and publication.', mapLabel: 'Global historical activity map',
    regionTitle: 'Verified broad regions', regionHint: 'Select a region to see ships and original reports.',
    regionNote: 'Shapes are approximate. Entries lacking geographic evidence remain in the history table.',
    noMapRegions: 'There are no sourced map regions for these filters.', regionCount: (count) => `${count} historical records`,
    notes: 'Service records apply as of the cited dates. The map and timeline cover completed public events.',
    fleetSubtitle: 'Review sources, dates and verification for each ship.',
    detailNote: 'Service status applies to the stated source date. Expand the evidence for individual fields.',
    shipOnMap: 'View ship history', translationPending: 'Chinese name pending verification',
    deployment: 'Completed deployment', maintenance: 'Historical maintenance', overhaul: 'Overhaul milestone', exercise: 'Historical exercise',
    ceremony: 'Historical ceremony', portVisit: 'Historical port call', transition: 'Historical carrier handover'
  }
};

const icons = {
  ship: '<path d="M3 13h18l-3 5H6l-3-5Zm4 0V9h10v4M12 9V5m0 0h3M3 21c2 0 2-1 4-1s2 1 5 1 3-1 5-1 2 1 4 1"/>',
  compass: '<circle cx="12" cy="12" r="8.5"/><path d="m15.5 8.5-2 5-5 2 2-5 5-2Z"/>',
  target: '<circle cx="12" cy="12" r="6.5"/><circle cx="12" cy="12" r="2.5"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3"/>',
  tool: '<path d="M20 6a5 5 0 0 1-6 6l-7 7a2 2 0 0 1-3-3l7-7a5 5 0 0 1 6-6l-3 3 3 3 3-3Z"/>',
  anchor: '<circle cx="12" cy="5" r="2"/><path d="M12 7v13m-4-9h8M4 14a8 6 0 0 0 16 0M4 14v3m16-3v3"/>',
  help: '<circle cx="12" cy="12" r="8.5"/><path d="M9.5 9a2.5 2.5 0 1 1 4.2 1.8c-1.3 1-1.7 1.3-1.7 2.7m0 2.8v.1"/>',
  calendar: '<rect x="4" y="6" width="16" height="14" rx="2"/><path d="M4 10h16m-4-6v4M8 4v4"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
  area: '<rect x="5" y="6" width="14" height="12" rx="3" stroke-dasharray="3 2"/><circle cx="12" cy="12" r="1.5"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5m0-8v.1"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16m-16 5h16M10 10v9"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>'
};

const statuses = { all: 'ship', deployed: 'compass', training: 'target', maintenance: 'tool', port: 'anchor', unknown: 'help' };
const select = (selector) => document.querySelector(selector);
const dialog = select('#ship-dialog');
const mapElement = select('#map');
const resetMap = select('#reset-map');
const centerLongitude = 162;
const displayLongitudes = [centerLongitude - 180, centerLongitude + 180];

const demoMode = new URLSearchParams(location.search).get('mode') === 'demo';
let allHistory;
let regionCatalogue = {};
let sourceNames = new Map();
let visibleHistory = [];
let language = 'zh';
let activeFilter = 'all';
let activeActivity = 'all';
let activeShip;
let activeRegion;
let fleetData;
let research;
let map;
const failedDatasets = new Set();
let mapFailed = false;
const mapRegions = new Map();
const oceanLabels = [];

const t = (key) => (!demoMode ? publicCopy[language][key] : undefined) ??
  copy[language][key] ?? researchCopy[language][key] ?? publicCopy[language][key];
const shipMatchesFilter = (ship) => shipMatches(ship, select('#ship-filter').value);
const matchingShips = () => (fleetData?.fleet ?? []).filter(shipMatchesFilter);
const filteredHistory = () => {
  const hulls = new Set(matchingShips().map((ship) => ship.hull));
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

function renderMetrics() {
  const demoCounts = Object.fromEntries(Object.keys(statuses).map((status) => [status, 0]));
  const confirmedPorts = fleetData?.fleet.filter(({ fields }) => fields.homePort.state === 'verified').length;
  demoCounts.all = fleetData?.fleet.length;
  if (demoMode && fleetData) for (const ship of fleetData.fleet) demoCounts[ship.demoStatus] += 1;
  const metrics = demoMode
    ? Object.entries(statuses).map(([status, symbol]) => [status, status === 'all' ? 'total' : status, symbol, fleetData ? demoCounts[status] : undefined])
    : [
        ['all', 'rosterTotal', 'ship', fleetData?.fleet.length],
        ['all', 'portTotal', 'anchor', confirmedPorts],
        ['all', 'historyTotal', 'calendar', allHistory?.length],
        ['all', 'historyCovered', 'globe', allHistory && new Set(allHistory.map(({ hull }) => hull).filter(Boolean)).size]
      ];
  select('#metrics').innerHTML = metrics.map(([status, label, symbol, count]) => `
    <div class="metric tone-${status}" data-metric="${status}">
      <div class="metric-label"><span>${t(label)}</span><span class="metric-icon">${icon(symbol)}</span></div>
      <strong class="metric-value"${count == null ? ` aria-label="${t('unavailable')}"` : ''}>${count ?? '—'}</strong>
    </div>`).join('');
}

function renderFilters() {
  if (!demoMode || !fleetData) return;
  select('#filters').innerHTML = Object.keys(statuses).map((status) => `
    <button type="button" data-filter="${status}" class="filter tone-${status}" aria-pressed="${status === activeFilter}">
      ${status === 'all' ? '' : '<span class="signal"></span>'}${t(status)}
    </button>`).join('');
}

function renderFleet() {
  const ships = matchingShips().filter((ship) => !demoMode || activeFilter === 'all' || ship.demoStatus === activeFilter);
  const emptyText = t(fleetData ? 'empty' : 'unavailable');
  select('#result-count').textContent = fleetData ? t('results')(ships.length, fleetData.fleet.length) : '';
  select('#fleet-cards').innerHTML = ships.map((ship) => `
    <article class="ship-card">
      <button type="button" class="card-button" data-ship="${escapeHtml(ship.hull)}" aria-haspopup="dialog">
        <span class="card-top"><span class="hull">${escapeHtml(ship.hull)}</span>${demoMode ? statusPill(ship.demoStatus) : serviceCell(ship)}</span>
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
      <td>${time(ship.commissioned)}</td><td>${demoMode ? statusPill(ship.demoStatus) : serviceCell(ship)}</td><td>${time(fleetData.rosterDate)}</td>
    </tr>`).join('') || `<tr><td colspan="7">${emptyText}</td></tr>`;
}

function shipName(ship, locale) {
  const name = escapeHtml(ship.name[locale] ?? t('missing'));
  return locale === 'zh' && !demoMode && ship.fields.nameZh.state === 'pending'
    ? `${name} <span class="provisional-name" title="${t('translationPending')}" aria-label="${t('translationPending')}">†</span>`
    : name;
}

function portCell(ship) {
  return escapeHtml(ship.fields.homePort.state === 'verified' ? ship.homePort?.[language] ?? t('missing') : t('pending'));
}

function serviceCell(ship) {
  const field = ship.fields.serviceStatus;
  return field.state === 'verified'
    ? `<span class="service-evidence">${escapeHtml(ship.serviceStatus?.[language])} · ${time(field.asOf)}</span>`
    : t('pending');
}

function renderDetail(ship) {
  const particulars = [
    ['class', t(ship.class) ?? t('missing')], ['homePort', portCell(ship)],
    ['commissioned', time(ship.commissioned)], ['recordDate', time(fleetData.rosterDate)],
    ['serviceStatus', serviceCell(ship)],
    ...(demoMode ? [['status', statusPill(ship.demoStatus)], ['demoDate', time(fleetData.demoStatusDate)]] : [])
  ];
  select('#ship-detail').innerHTML = `
    <div class="hull">${escapeHtml(ship.hull)}</div>
    <h2 id="detail-title">${shipName(ship, language)}</h2>
    <p class="ship-second-name" lang="${otherLanguage()}">${shipName(ship, otherLanguage())}</p>
    <dl class="detail-list">
      ${particulars.map(([key, value]) => `<div><dt>${t(key)}</dt><dd>${value}</dd></div>`).join('')}
    </dl>
    <p class="detail-note">${t('detailNote')}</p>
    ${!demoMode && ship.fields.nameZh.state === 'pending' ? `<p class="detail-note">${t('translationPending')}</p>` : ''}
    ${!demoMode ? `<button class="control" type="button" data-filter-hull="${escapeHtml(ship.hull)}">${t('shipOnMap')}</button>` : ''}
    ${renderEvidence(ship, fleetData.freshnessDays, { t, escapeHtml, time })}`;
}

function formatPeriod(period) {
  return period.split('/').join(' – ');
}

function displayedRegions() {
  return demoMode ? fleetData?.regions ?? [] : groupRegions(visibleHistory, regionCatalogue);
}

function renderRegionDetails(region) {
  select('#region-details').innerHTML = demoMode || !region?.records ? '' : region.records.map((record) => {
    const ship = fleetData?.fleet.find((entry) => entry.hull === record.hull);
    const source = sourceNames.get(record.sourceId);
    return `<article>
      <strong>${escapeHtml(record.title[language])}</strong>
      <p><button class="table-link" type="button" data-filter-hull="${escapeHtml(record.hull)}">${escapeHtml(ship?.name[language] ?? record.hull)} · ${escapeHtml(record.hull)}</button></p>
      <p>${escapeHtml(t(record.activityType) ?? t('missing'))} · ${time(record.eventDate)}${record.eventEndDate ? ` – ${time(record.eventEndDate)}` : ''}</p>
      <a href="${escapeHtml(record.originalUrl)}" target="_blank" rel="noopener noreferrer">${escapeHtml(source?.[language] ?? t('original'))} <span aria-hidden="true">↗</span></a>
    </article>`;
  }).join('');
}

function renderRegions() {
  const regions = displayedRegions();
  select('#regions').innerHTML = regions.map((region) => `
    <button class="region-button" type="button" data-region="${escapeHtml(region.id)}" aria-pressed="${region.id === activeRegion}">
      <span class="region-symbol">${icon('area')}</span>
      <span><strong>${escapeHtml(region.name[language])}</strong><small>${escapeHtml(demoMode ? formatPeriod(region.period) : t('regionCount')(region.records.length))}</small></span>
      <span class="region-chevron">${icon('chevron')}</span>
    </button>`).join('') || `<p class="map-empty">${t(
      [demoMode ? 'demo' : 'public-history', 'history-regions'].some((key) => failedDatasets.has(key)) ? 'unavailable' : 'noMapRegions'
    )}</p>`;
  renderRegionDetails(regions.find((region) => region.id === activeRegion));
}

function labelIcon(text, classes) {
  return L.divIcon({ html: `<span>${escapeHtml(text)}</span>`, className: `map-label ${classes}`, iconSize: [0, 0], iconAnchor: [0, 0] });
}

function regionStyle(selected) {
  if (!demoMode) return { color: selected ? '#b5f3fa' : '#72c3d5', weight: selected ? 2 : 1.4, fillColor: '#5db3c2',
    fillOpacity: selected ? 0.26 : 0.16, dashArray: '5 4' };
  return { color: selected ? '#ffa4aa' : '#d47785', weight: selected ? 2 : 1.4, fillColor: '#df6878',
    fillOpacity: selected ? 0.24 : 0.15, dashArray: '5 4' };
}

function updateRegionSelection() {
  select('#regions').querySelectorAll('[data-region]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.region === activeRegion));
  });
  for (const [id, layers] of mapRegions) {
    const selected = id === activeRegion;
    layers.area.setStyle(regionStyle(selected));
    layers.label.setIcon(labelIcon(layers.region.name[language], selected ? 'is-selected' : ''));
    layers.label.getElement().style.cursor = 'pointer';
  }
}

function focusRegion(id) {
  const layers = mapRegions.get(id);
  const region = layers?.region ?? displayedRegions().find((entry) => entry.id === id);
  if (!region) return;
  activeRegion = id;
  updateRegionSelection();
  renderRegionDetails(region);
  if (layers) map.fitBounds(layers.bounds.pad(0.55), { maxZoom: 3.25, animate: false });
}

function resetView() {
  activeRegion = undefined;
  updateRegionSelection();
  renderRegionDetails();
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
  for (const [key, [latitude, longitude]] of [['pacific', [-8, 180]], ['atlantic', [9, -38]], ['indian', [-20, 82]]]) {
    const point = [latitude, L.Util.wrapNum(longitude, displayLongitudes)];
    const label = L.marker(point, { icon: labelIcon(t(key), 'ocean-label'), interactive: false, keyboard: false }).addTo(map);
    oceanLabels.push({ key, label });
  }
  resetMap.disabled = false;
  map.on('resize', () => {
    if (!activeRegion) resetView();
  });
  refreshMap();
  translateMap();
}

function refreshMap() {
  const regions = displayedRegions();
  if (activeRegion && !regions.some(({ id }) => id === activeRegion)) {
    if (map) resetView();
    activeRegion = undefined;
  }
  if (map) {
    for (const { area, label } of mapRegions.values()) {
      area.remove();
      label.remove();
    }
    mapRegions.clear();
    for (const region of regions) {
      const [[south, west], [north, east]] = region.bounds;
      const middle = (west + east) / 2;
      const offset = L.Util.wrapNum(middle, displayLongitudes) - middle;
      const bounds = L.latLngBounds([south, west + offset], [north, east + offset]);
      const area = L.rectangle(bounds, regionStyle(false)).addTo(map);
      const label = L.marker(bounds.getCenter(), { icon: labelIcon(region.name[language], ''), keyboard: false }).addTo(map);
      for (const layer of [area, label]) layer.on('click', () => focusRegion(region.id));
      mapRegions.set(region.id, { area, label, region, bounds });
    }
  }
  renderRegions();
  updateRegionSelection();
}

function translateMap() {
  if (!map) return;
  const zoomIn = mapElement.querySelector('.leaflet-control-zoom-in');
  const zoomOut = mapElement.querySelector('.leaflet-control-zoom-out');
  for (const [control, key] of [[zoomIn, 'zoomIn'], [zoomOut, 'zoomOut']]) {
    control.title = t(key);
    control.setAttribute('aria-label', t(key));
  }
  for (const { key, label } of oceanLabels) label.setIcon(labelIcon(t(key), 'ocean-label'));
  updateRegionSelection();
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
  select('#metrics').setAttribute('aria-label', t('metricLabel'));
  select('#filters').hidden = !demoMode;
  select('#filters').setAttribute('aria-label', t('filterLabel'));
  mapElement.setAttribute('aria-label', t('mapLabel'));
  renderErrors();
  select('#activity-filter').innerHTML = ['all', ...activityTypes].map((kind) =>
    `<option value="${kind}" ${kind === activeActivity ? 'selected' : ''}>${t(kind)}</option>`).join('');
  select('#ship-options').innerHTML = (fleetData?.fleet ?? []).map((ship) =>
    `<option value="${escapeHtml(ship.hull)}">${escapeHtml(ship.name[language] ?? '')}</option>`).join('');
  select('#fleet-status-heading').textContent = t(demoMode ? 'status' : 'serviceStatus');
  select('#mode-link').textContent = t(demoMode ? 'researchMode' : 'demoMode');
  renderMetrics();
  renderFilters();
  renderFleet();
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
  const button = event.target.closest('[data-region]');
  if (button) focusRegion(button.dataset.region);
});

function applyPublicFilters() {
  if (demoMode) return;
  activeActivity = select('#activity-filter').value;
  renderFleet();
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
  const region = event.target.closest('[data-history-region]');
  if (filter && !demoMode) {
    if (dialog.open) dialog.close();
    select('#ship-filter').value = filter.dataset.filterHull;
    select('#activity-filter').value = 'all';
    applyPublicFilters();
    select('#historical-map').scrollIntoView();
  }
  if (region && !demoMode) {
    focusRegion(region.dataset.historyRegion);
    select('#historical-map').scrollIntoView();
  }
});

select('#demo-badge').hidden = !demoMode;
select('#mode-link').href = demoMode ? '?' : '?mode=demo';
select('#map-filters').hidden = demoMode;
document.documentElement.classList.toggle('demo-mode', demoMode);

resetMap.addEventListener('click', resetView);

function updateNavigation() {
  const section = window.location.hash === '#sources' ? '#updates' : window.location.hash;
  const current = ['#fleet', '#history', '#updates'].includes(section) ? section : '#overview';
  select('.primary-nav').querySelectorAll('a').forEach((link) => {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}

window.addEventListener('hashchange', updateNavigation);
updateNavigation();

async function initialize() {
  // The standalone build defines this lexical constant in the same script as the app.
  const embedded = typeof carrierPreviewData === 'undefined' ? null : carrierPreviewData;
  const names = ['profiles', 'public-history', 'sources', 'updates', 'archive-status', 'history-regions', 'basemap'];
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
  sourceNames = new Map((catalogue?.sources ?? []).map(({ id, name }) => [id, name]));
  allHistory = history ? publicRecords(history) : undefined;
  fleetData = archive && (!demoMode || demo) ? toFleet(archive, demo) : undefined;
  research = createResearch({
    archive, history, catalogue, log: data.updates, archiveStatus: data['archive-status'],
    regions: demo?.regions, demoMode, ships: fleetData?.fleet ?? [], filteredHistory,
    hasRegion: (id) => Object.hasOwn(regionCatalogue, id),
    onHistoryResults(records) {
      visibleHistory = records;
      refreshMap();
    }
  }, { t, escapeHtml, time });

  try {
    if (typeof L === 'undefined') throw new Error('Leaflet script did not load');
    initializeMap(data.basemap);
  } catch (error) {
    console.error(error);
    map?.remove();
    map = undefined;
    mapRegions.clear();
    oceanLabels.length = 0;
    resetMap.disabled = true;
    mapFailed = true;
  }
  renderLanguage();
}

initialize();
