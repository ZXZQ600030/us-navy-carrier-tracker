import { isoDay, validWeeklyDataset } from './weekly.mjs';

const isObject = (value) => value !== null && typeof value === 'object' && !Array.isArray(value);
const isDate = (value) => typeof value === 'string' && Number.isFinite(Date.parse(value));
const isBilingual = (value) => isObject(value) && typeof value.zh === 'string' && typeof value.en === 'string';

const profileFields = ['hull', 'nameZh', 'nameEn', 'class', 'commissioned', 'homePort', 'serviceStatus'];
const profilesValid = (data) => Array.isArray(data.verifiedRoster?.hulls) && isDate(data.verifiedRoster.asOf) &&
  isObject(data.currentRoster) && Array.isArray(data.ships) && data.ships.every((ship) => isObject(ship?.fields) &&
    profileFields.every((key) => isObject(ship.fields[key]) && Array.isArray(ship.fields[key].sourceUrls)));

const regionCatalogue = (data) => Object.values(data).every((region) => isBilingual(region?.name) &&
  Array.isArray(region.bounds) && region.bounds.length === 2 && region.bounds.every((corner) =>
    Array.isArray(corner) && corner.length === 2 && corner.every(Number.isFinite)));

const validators = {
  'base-fleet': ({ schemaVersion, ships }) => schemaVersion === 1 && Array.isArray(ships) && ships.length > 0 &&
    ships.every((ship) => isObject(ship) && typeof ship.hull === 'string' && /^CVN-[1-9]\d{1,2}$/.test(ship.hull) &&
      isBilingual(ship.name) && ['nimitz', 'ford'].includes(ship.class) &&
      (ship.homePort === null || isBilingual(ship.homePort)) && isoDay(ship.commissioned)) &&
    new Set(ships.map(({ hull }) => hull)).size === ships.length,
  'weekly-summary': validWeeklyDataset,
  profiles: profilesValid,
  'fleet-config': ({ schemaVersion, hulls, countEvidence }) => schemaVersion === 1 &&
    Array.isArray(hulls) && hulls.length > 0 && new Set(hulls).size === hulls.length &&
    hulls.every((hull) => typeof hull === 'string' && /^CVN-\d+$/.test(hull)) &&
    isDate(countEvidence?.asOf) && isDate(countEvidence.reportDate) &&
    countEvidence.asOf <= countEvidence.reportDate && Number.isInteger(countEvidence.count) &&
    countEvidence.count > 0 && /^https:\/\//.test(countEvidence.sourceUrl),
  'public-history': (data) => Number.isFinite(data.minimumDelayDays) && Array.isArray(data.records) &&
    data.records.every((record) => isBilingual(record?.title) && isBilingual(record.region) && isObject(record.verification)),
  sources: (data) => Array.isArray(data.sources) &&
    data.sources.every((source) => typeof source?.id === 'string' && isBilingual(source.name) && Array.isArray(source.endpoints)),
  updates: (data) => Array.isArray(data.entries) &&
    data.entries.every((entry) => isDate(entry?.date) && Array.isArray(entry.sourceIds)),
  'archive-status': (data) => isDate(data.databaseUpdatedAt) &&
    (data.lastSuccessfulRun == null || isDate(data.lastSuccessfulRun.finishedAt)) &&
    (data.latestWorkBatch == null || (isObject(data.latestWorkBatch) &&
      typeof data.latestWorkBatch.digest === 'string' && /^[0-9a-f]{64}$/.test(data.latestWorkBatch.digest) &&
      Array.isArray(data.latestWorkBatch.hulls) && new Set(data.latestWorkBatch.hulls).size === data.latestWorkBatch.hulls.length &&
      data.latestWorkBatch.hulls.every((hull) => typeof hull === 'string' && /^CVN-[1-9][0-9]{1,2}$/.test(hull)))),
  'history-regions': regionCatalogue,
  'map-regions': regionCatalogue,
  basemap: (data) => data.land?.type === 'FeatureCollection' && Array.isArray(data.land.features) &&
    data.borders?.type === 'MultiLineString' && Array.isArray(data.borders.coordinates),
  demo: (data) => data.mode === 'demo' && isObject(data.shipStatuses) && Array.isArray(data.regions)
};

export async function loadDataset(name, { embedded, fetchResource = fetch } = {}) {
  const path = `./data/${name}.json`;
  try {
    let data;
    if (embedded) {
      if (!Object.hasOwn(embedded, name)) throw new Error('Missing embedded dataset');
      data = embedded[name];
    } else {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10_000);
      try {
        const response = await fetchResource(path, { signal: controller.signal });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        data = await response.json();
      } finally {
        clearTimeout(timeout);
      }
    }
    if (!isObject(data) || !validators[name](data)) throw new TypeError('Invalid dataset structure');
    return data;
  } catch (cause) {
    throw new Error(`${path}: ${cause.message}`, { cause });
  }
}
