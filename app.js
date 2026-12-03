import { loadDataset } from './data-loader.mjs';
import { weeklyRegions } from './weekly.mjs';
import { createWorkbook } from './workbook.mjs';

const copy = {
  zh: {
    skip: '跳至主要内容', navOverview: '首页', navFleet: '舰队档案', title: '美国海军航母监测',
    fleetScale: '基础舰队规模', fleetSize: (size) => `${size} 艘`, fleetTitle: '舰队档案',
    weeklyTitle: 'USNI 周度研究摘要', reportDate: '原始报告发布日期', updatedOn: '研究更新时间',
    source: '查看原始报告 ↗', loading: '载入资料…', waiting: '等待首期 Work 周报摘要通过审核。',
    unavailable: '资料暂不可用。', noRegions: '本期暂无符合 90 天时滞要求的地图标注。',
    mapNote: '图标表示本期报道中至少滞后 90 天的概略区域。', mapLabel: '太平洋居中的周报地图',
    resetMap: '重置视图', zoomIn: '放大地图', zoomOut: '缩小地图', mapFailed: '地图暂不可用。',
    export: '导出 Excel', exportFailed: '无法导出 Excel。', tableTitle: '舰艇汇总表',
    hull: '舷号', shipName: '舰名', class: '舰级', homePort: '母港', commissioned: '服役日期',
    nameZh: '中文舰名', nameEn: '英文舰名', nimitz: '尼米兹级', ford: '杰拉尔德·R·福特级',
    unknown: '未知', close: '关闭详情',
  },
  en: {
    skip: 'Skip to main content', navOverview: 'Home', navFleet: 'Fleet profiles', title: 'U.S. Navy Carrier Tracker',
    fleetScale: 'Base fleet size', fleetSize: (size) => `${size} carriers`, fleetTitle: 'Fleet profiles',
    weeklyTitle: 'USNI Weekly Research Summary', reportDate: 'Original publication date', updatedOn: 'Research updated',
    source: 'Read the original report ↗', loading: 'Loading…', waiting: 'Awaiting approval of the first Work summary.',
    unavailable: 'Data temporarily unavailable.', noRegions: 'This issue has no map entries eligible under the 90-day delay.',
    mapNote: 'Markers show broad areas from this issue with a delay of at least 90 days.', mapLabel: 'Pacific-centered weekly report map',
    resetMap: 'Reset view', zoomIn: 'Zoom in', zoomOut: 'Zoom out', mapFailed: 'Map temporarily unavailable.',
    export: 'Export Excel', exportFailed: 'Excel download failed.', tableTitle: 'Fleet summary',
    hull: 'Hull number', shipName: 'Name', class: 'Class', homePort: 'Home port', commissioned: 'Commissioned',
    nameZh: 'Chinese name', nameEn: 'English name', nimitz: 'Nimitz class', ford: 'Gerald R. Ford class',
    unknown: 'Unknown', close: 'Close details',
  },
};

const icons = {
  ship: '<path d="M3 13h18l-3 5H6l-3-5Zm4 0V9h10v4M12 9V5m0 0h3M3 21c2 0 2-1 4-1s2 1 5 1 3-1 4-1 2 1 4 1"/>',
  carrier: '<path d="M2 11h20l-3.5 6H5.5L2 11Zm4.5 0v-2h10m-3 0V6H17v3M3 20h18"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><ellipse cx="12" cy="12" rx="3.7" ry="8.5"/><path d="M3.5 12h17"/>',
  chevron: '<path d="m9 6 6 6-6 6"/>',
  table: '<rect x="4" y="5" width="16" height="14" rx="2"/><path d="M4 10h16m-16 5h16M10 10v9"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
  download: '<path d="M12 3v12m-4-4 4 4 4-4M5 16v4h14v-4"/>',
};

const select = (selector) => document.querySelector(selector);
const dialog = select('#ship-dialog');
const resetMap = select('#reset-map');
const centerLongitude = 162;
let language = 'zh';
let fleet;
let weekly;
let geography;
let selectedShip;
let map;
let zoom;
let mapUnavailable = false;

const t = (key) => copy[language][key];
const otherLanguage = () => language === 'zh' ? 'en' : 'zh';
const icon = (name) => `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name]}</svg>`;

function escapeHtml(text) {
  const entities = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, (character) => entities[character]);
}

function time(date) {
  return `<time datetime="${escapeHtml(date)}">${escapeHtml(date)}</time>`;
}

function name(ship, locale = language) {
  return escapeHtml(ship.name[locale]);
}

function port(ship) {
  return escapeHtml(ship.homePort?.[language] ?? t('unknown'));
}

function renderFleet() {
  const ships = fleet?.ships ?? [];
  select('#fleet-scale').textContent = fleet ? t('fleetSize')(ships.length) : '—';
  select('#export-research').disabled = !fleet;
  select('#fleet-cards').innerHTML = ships.map((ship) => `
    <article class="ship-card">
      <button type="button" class="card-button" data-ship="${escapeHtml(ship.hull)}" aria-haspopup="dialog">
        <span class="hull">${escapeHtml(ship.hull)}</span>
        <span class="ship-name">${name(ship)}</span>
        <span class="ship-second-name" lang="${otherLanguage()}">${name(ship, otherLanguage())}</span>
        <span class="card-bottom"><span>${t(ship.class)} · ${port(ship)}</span><span class="card-arrow">${icon('chevron')}</span></span>
      </button>
    </article>`).join('') || `<p class="empty">${t(fleet === undefined ? 'loading' : 'unavailable')}</p>`;
  select('#fleet-rows').innerHTML = ships.map((ship) => `
    <tr>
      <td class="hull">${escapeHtml(ship.hull)}</td>
      <td><button type="button" class="table-link" data-ship="${escapeHtml(ship.hull)}" aria-haspopup="dialog">${name(ship)}</button>
        <span class="table-secondary" lang="${otherLanguage()}">${name(ship, otherLanguage())}</span></td>
      <td>${t(ship.class)}</td><td>${port(ship)}</td><td>${time(ship.commissioned)}</td>
    </tr>`).join('');
}

function renderDetail(ship) {
  select('#ship-detail').innerHTML = `
    <div class="hull">${escapeHtml(ship.hull)}</div>
    <h2 id="detail-title">${name(ship)}</h2>
    <p class="ship-second-name" lang="${otherLanguage()}">${name(ship, otherLanguage())}</p>
    <dl class="detail-list">
      <div><dt>${t('class')}</dt><dd>${t(ship.class)}</dd></div>
      <div><dt>${t('homePort')}</dt><dd>${port(ship)}</dd></div>
      <div><dt>${t('commissioned')}</dt><dd>${time(ship.commissioned)}</dd></div>
    </dl>`;
}

function renderWeekly() {
  const issue = weekly?.issue;
  const source = select('#weekly-source');
  source.hidden = select('#weekly-dates').hidden = !issue;
  if (issue) {
    source.href = issue.reportUrl;
    for (const [selector, value] of [['#report-date', issue.reportDate], ['#updated-on', issue.updatedOn]]) {
      const date = select(selector);
      date.dateTime = date.textContent = value;
    }
  }
  select('#weekly-summary').textContent = issue?.summary[language] ??
    t(weekly === undefined ? 'loading' : weekly ? 'waiting' : 'unavailable');

  const entries = weeklyRegions(issue, fleet?.ships ?? [], geography);
  select('#map-note').textContent = mapUnavailable || (issue?.regions.length && (!geography || !fleet))
    ? t('mapFailed') : issue ? t(entries.length ? 'mapNote' : 'noRegions') : '';
}

function resetView() {
  const compact = map.getSize().x < 600;
  const spread = compact ? 172 : 178;
  map.fitBounds([[compact ? -61 : -59, centerLongitude - spread], [compact ? 76 : 75, centerLongitude + spread]],
    { animate: false, padding: [6, 8] });
}

function initializeMap(basemap) {
  map = L.map(select('#map'), {
    crs: L.CRS.EPSG4326, preferCanvas: true, minZoom: -1.25, maxZoom: 4.5, zoomSnap: 0, zoomDelta: 0.5,
    maxBounds: [[-85, centerLongitude - 210], [85, centerLongitude + 210]],
    maxBoundsViscosity: 0.7, scrollWheelZoom: false, zoomControl: false,
  });
  zoom = L.control.zoom({ position: 'bottomleft' }).addTo(map);
  map.attributionControl.setPrefix(false);
  map.attributionControl.addAttribution('<a href="https://www.naturalearthdata.com/" target="_blank" rel="noopener noreferrer">Natural Earth</a> · <a href="https://leafletjs.com/" target="_blank" rel="noopener noreferrer">Leaflet</a>');
  resetView();
  const gridStyle = { color: '#264055', weight: 1, opacity: 0.62, interactive: false };
  for (let longitude = -30; longitude <= 360; longitude += 30) {
    L.polyline([[-75, longitude], [82, longitude]], gridStyle).addTo(map);
  }
  for (let latitude = -60; latitude <= 75; latitude += 15) {
    L.polyline([[latitude, -30], [latitude, 360]], gridStyle).addTo(map);
  }
  for (const offset of [0, 360]) {
    const coordsToLatLng = ([longitude, latitude]) => L.latLng(latitude, longitude + offset);
    L.geoJSON(basemap.land, {
      coordsToLatLng, interactive: false, style: { color: '#3c556d', weight: 0.8, fillColor: '#22384e', fillOpacity: 1 },
    }).addTo(map);
    L.geoJSON(basemap.borders, {
      coordsToLatLng, interactive: false, style: { color: '#455f77', weight: 0.55, opacity: 0.72 },
    }).addTo(map);
  }
  const offsets = new Map();
  for (const { hull, regionId } of weeklyRegions(weekly?.issue, fleet?.ships ?? [], geography)) {
    const [[south, west], [north, east]] = geography[regionId].bounds;
    const longitude = L.Util.wrapNum((west + east) / 2, [centerLongitude - 180, centerLongitude + 180]);
    const offset = offsets.get(regionId) ?? 0;
    offsets.set(regionId, offset + 1);
    L.marker([(south + north) / 2, longitude], {
      interactive: false, keyboard: false, title: hull,
      icon: L.divIcon({
        className: 'carrier-marker', html: `<span>${icon('carrier')}${escapeHtml(hull)}</span>`,
        iconSize: [70, 27], iconAnchor: [35, 14 - offset * 30],
      }),
    }).addTo(map);
  }
  map.on('resize', resetView);
  resetMap.disabled = false;
}

function renderLanguage() {
  document.documentElement.lang = language === 'zh' ? 'zh-CN' : 'en';
  document.querySelectorAll('[data-i18n]').forEach((element) => { element.textContent = t(element.dataset.i18n); });
  document.querySelectorAll('[data-lang]').forEach((button) => {
    button.setAttribute('aria-pressed', String(button.dataset.lang === language));
  });
  select('#map').setAttribute('aria-label', t('mapLabel'));
  for (const [selector, title] of [['.leaflet-control-zoom-in', 'zoomIn'], ['.leaflet-control-zoom-out', 'zoomOut']]) {
    const control = zoom?.getContainer().querySelector(selector);
    control?.setAttribute('title', t(title));
    control?.setAttribute('aria-label', t(title));
  }
  renderWeekly();
  renderFleet();
  if (dialog.open && selectedShip) renderDetail(selectedShip);
}

document.querySelectorAll('[data-icon]').forEach((element) => { element.innerHTML = icon(element.dataset.icon); });
document.querySelectorAll('[data-lang]').forEach((button) => button.addEventListener('click', () => {
  language = button.dataset.lang;
  renderLanguage();
}));
select('#fleet').addEventListener('click', (event) => {
  const button = event.target.closest('[data-ship]');
  if (!button) return;
  selectedShip = fleet.ships.find(({ hull }) => hull === button.dataset.ship);
  renderDetail(selectedShip);
  dialog.showModal();
});
select('#close-detail').addEventListener('click', () => dialog.close());
dialog.addEventListener('click', (event) => { if (event.target === dialog) dialog.close(); });
resetMap.addEventListener('click', resetView);
function selectNavigation() {
  const current = location.hash === '#fleet' ? '#fleet' : '#overview';
  document.querySelectorAll('.primary-nav a').forEach((link) => {
    if (link.hash === current) link.setAttribute('aria-current', 'location');
    else link.removeAttribute('aria-current');
  });
}
window.addEventListener('hashchange', selectNavigation);
selectNavigation();

select('#export-research').addEventListener('click', () => {
  const output = select('#export-message');
  try {
    const rows = [
      ['hull', 'nameZh', 'nameEn', 'class', 'homePort', 'commissioned'].map(t),
      ...fleet.ships.map((ship) => [
        ship.hull, ship.name.zh, ship.name.en, t(ship.class), ship.homePort?.[language] ?? t('unknown'), ship.commissioned,
      ]),
    ];
    const blob = new Blob([createWorkbook([{ name: t('fleetTitle'), rows }])],
      { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'carrier-base-fleet.xlsx';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
    output.textContent = '';
  } catch (error) {
    console.error(error);
    output.textContent = t('exportFailed');
  }
});

async function initialize() {
  const embedded = typeof carrierPreviewData === 'undefined' ? null : carrierPreviewData;
  const datasets = ['base-fleet', 'weekly-summary', 'basemap', 'map-regions'];
  let basemap;
  [fleet, weekly, basemap, geography] = await Promise.all(datasets.map(async (dataset) => {
    try {
      return await loadDataset(dataset, { embedded });
    } catch (error) {
      console.error(error);
      return null;
    }
  }));
  try {
    if (!basemap || typeof L === 'undefined') throw new Error('Map resources unavailable');
    initializeMap(basemap);
  } catch (error) {
    console.error(error);
    map?.remove();
    mapUnavailable = true;
  }
  renderLanguage();
}

initialize();
