const assert = require('node:assert/strict');
const test = require('node:test');
const profiles = require('../data/profiles.json');
const demo = require('../data/demo.json');
const history = require('../data/public-history.json');
const archiveStatus = require('../data/archive-status.json');
const sourceCatalogue = require('../data/sources.json');
const log = require('../data/updates.json');
const basemap = require('../data/basemap.json');

function checkDate(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value);
}

function checkBilingual(record) {
  assert.match(record.zh, /\p{Script=Han}/u);
  assert.match(record.en, /[A-Za-z]/);
}

test('dated snapshot and independently reviewed profiles preserve provenance', () => {
  checkDate(profiles.snapshotDate);
  if (profiles.currentRoster.state === 'pending') {
    assert.equal(profiles.currentRoster.count, null);
    assert.equal(profiles.currentRoster.verifiedAt, null);
  } else {
    assert.equal(profiles.currentRoster.state, 'verified');
    assert.ok(Number.isInteger(profiles.currentRoster.count));
    checkDate(profiles.currentRoster.verifiedAt);
  }
  assert.ok(profiles.currentRoster.sourceUrls.length >= 2);
  checkDate(profiles.currentRoster.attemptedAt);
  const hulls = new Set(profiles.ships.map(({ id }) => id));
  assert.equal(hulls.size, profiles.ships.length);
  assert.ok(profiles.verifiedRoster.hulls.every((id) => hulls.has(id)));
  for (const { id, fields } of profiles.ships) {
    assert.deepEqual(Object.keys(fields).sort(), ['class', 'commissioned', 'homePort', 'hull', 'nameEn', 'nameZh', 'serviceStatus']);
    assert.equal(fields.hull.value, id);
    if (fields.nameZh.value && fields.nameEn.value) checkBilingual({ zh: fields.nameZh.value, en: fields.nameEn.value });
    if (fields.homePort.value) checkBilingual(fields.homePort.value);
    if (fields.commissioned.value) checkDate(fields.commissioned.value);
    assert.ok(!fields.commissioned.verifiedAt || fields.commissioned.value <= fields.commissioned.verifiedAt);
    assert.ok(fields.class.value == null || ['ford', 'nimitz'].includes(fields.class.value));
    for (const field of Object.values(fields)) {
      if (field.state === 'pending') {
        assert.equal(field.verifiedAt, null);
        if (field === fields.serviceStatus) assert.equal(field.value, null);
      } else {
        assert.equal(field.state, 'verified');
        assert.notEqual(field.value, null);
        checkDate(field.verifiedAt);
        if (field.asOf != null) {
          checkDate(field.asOf);
          assert.ok(field.asOf <= field.verifiedAt);
        }
      }
      checkDate(field.attemptedAt);
      if (field.state === 'verified') assert.ok(field.sourceUrls.length > 0);
      for (const url of field.sourceUrls) assert.equal(new URL(url).protocol, 'https:');
    }
  }
});

test('data update time is distinct from a successful cloud run', () => {
  assert.equal(archiveStatus.schemaVersion, 1);
  const checkUtc = (value) => assert.equal(new Date(value).toISOString().replace('.000Z', 'Z'), value);
  checkUtc(archiveStatus.databaseUpdatedAt);
  if (archiveStatus.lastSuccessfulRun) {
    const run = archiveStatus.lastSuccessfulRun;
    checkUtc(run.finishedAt);
    assert.match(run.url, /^https:\/\/github\.com\/ZXZQ600030\/us-navy-carrier-tracker\/actions\/runs\/\d+$/);
  }
});

test('demo statuses and dating stay separate from real profiles and history', async () => {
  const { demoRecords, toFleet } = await import('../archive.mjs');
  assert.equal(demo.mode, 'demo');
  checkDate(demo.statusDate);
  assert.ok(Object.keys(demo.shipStatuses).every((hull) => profiles.ships.some(({ id }) => id === hull)));
  const statuses = ['deployed', 'training', 'maintenance', 'port', 'unknown'];
  assert.deepEqual([...new Set(Object.values(demo.shipStatuses))].sort(), statuses.sort());
  assert.equal(toFleet(profiles, demo).fleet.find(({ hull }) => hull === 'CVN-70').demoStatus, 'deployed');
  assert.equal(new Set(demo.regions.map(({ id }) => id)).size, demo.regions.length);
  for (const region of demo.regions) {
    assert.deepEqual(Object.keys(region).sort(), ['bounds', 'id', 'name', 'period']);
    checkBilingual(region.name);
    const [[south, west], [north, east]] = region.bounds;
    assert.ok(south >= -85 && north <= 85 && north - south >= 10);
    assert.ok(west >= -180 && east <= 180 && east - west >= 10);
  }
  for (const record of demoRecords(demo.regions)) {
    checkDate(record.eventDate);
    checkDate(record.eventEndDate);
    assert.ok(record.eventDate <= record.eventEndDate && record.eventEndDate < profiles.snapshotDate);
    assert.equal(record.verification.state, 'demo');
    assert.equal(record.originalUrl, null);
    assert.equal(record.reportDate, null);
  }
});

test('historical publishing applies the event and report delay, verification and original-source requirements', async () => {
  const { isStale, publicRecords } = await import('../archive.mjs');
  const fixture = {
    id: 'test-only', eventDate: '2025-02-01', eventEndDate: '2025-02-28', reportDate: '2025-03-01',
    sourceId: 'navy', originalUrl: 'https://example.org/test-only',
    verification: { state: 'verified', verifiedAt: '2025-06-22' }
  };
  const records = [
    fixture, { ...fixture, reportDate: '2025-05-16' }, { ...fixture, eventEndDate: '2025-05-16' },
    { ...fixture, verification: { state: 'pending', verifiedAt: null } },
    { ...fixture, originalUrl: null }, { ...fixture, sourceId: null }
  ];
  const now = Date.parse('2025-07-01');
  assert.deepEqual(publicRecords({ ...history, records }, now), [fixture]);
  assert.ok(isStale('2024-07-01', 365, now));
  assert.ok(!isStale('2024-07-02', 365, now));
  assert.ok(!isStale(null, 365, now));
});

test('history search matches either language, source and inclusive date overlap', async () => {
  const { demoRecords, searchRecords } = await import('../archive.mjs');
  const records = demoRecords(demo.regions);
  const sources = new Map(sourceCatalogue.sources.map((source) => [source.id, source]));
  const west = records.find((record) => record.id === 'western-pacific');
  const filters = { query: 'WESTERN pacific', from: '2024-03-31', to: '2024-03-31' };
  assert.deepEqual(searchRecords(records, filters, sources), [west]);
  assert.deepEqual(searchRecords(records, { ...filters, to: '2024-03-31', from: '2024-04-01' }, sources), []);
  assert.equal(searchRecords(records, { query: '地中海' }, sources)[0].id, 'mediterranean');
  assert.equal(searchRecords([{ ...west, sourceId: 'navy' }], { query: 'u.s. navy' }, sources).length, 1);
});

test('source catalogue and update log preserve attempted checks and blocked outcomes', () => {
  const ids = new Set(sourceCatalogue.sources.map(({ id }) => id));
  assert.ok(['dvids', 'hii', 'navsea', 'navy', 'nvr', 'usni'].every((id) => ids.has(id)));
  for (const source of sourceCatalogue.sources) {
    assert.ok(['proxyDenied', 'accessible', 'limited'].includes(source.access));
    if (source.access === 'proxyDenied') assert.ok(source.proxyStatus >= 400);
    if (source.access === 'accessible') assert.equal(source.httpStatus, 200);
    if (source.access === 'limited') assert.ok(source.httpStatus >= 400);
    checkDate(source.checkedAt);
    assert.equal(new URL(source.url).protocol, 'https:');
  }
  for (const entry of log.entries) {
    checkDate(entry.date);
    assert.ok(entry.sourceIds.every((id) => ids.has(id)));
  }
  for (const note of profiles.currentRoster.referenceNotes ?? []) {
    checkDate(note.date);
    assert.equal(new URL(note.url).protocol, 'https:');
  }
  for (const record of history.records) {
    assert.ok(ids.has(record.sourceId));
    assert.equal(new URL(record.originalUrl).protocol, 'https:');
    checkDate(record.eventDate);
    checkDate(record.reportDate);
    if (record.verification.state === 'verified') checkDate(record.verification.verifiedAt);
  }
});

test('land polygons are split at the date line, preventing false lines across oceans', () => {
  assert.equal(basemap.land.type, 'FeatureCollection');
  assert.equal(basemap.borders.type, 'MultiLineString');
  const rings = basemap.land.features.flatMap(({ geometry }) => geometry.coordinates).flat();
  assert.ok(rings.length > 100);
  for (const ring of rings) {
    assert.deepEqual(ring[0], ring.at(-1));
    for (let index = 1; index < ring.length; index++) {
      const [longitude, latitude] = ring[index];
      const [previousLongitude, previousLatitude] = ring[index - 1];
      if (latitude < -84 && previousLatitude < -84) continue;
      assert.ok(Math.abs(longitude - previousLongitude) <= 180, `Unexpected segment: ${ring[index - 1]} → ${ring[index]}`);
    }
  }
});

test('formal view uses the dated roster and maps only verified reports with geographic evidence', async () => {
  const { activityTypes, historicalMarkers, publicRecords, searchRecords, shipMatches, toFleet } = await import('../archive.mjs');
  const regions = require('../data/history-regions.json');
  const { asOf, verifiedAt, sourceUrl, hulls } = profiles.verifiedRoster;
  checkDate(asOf);
  checkDate(verifiedAt);
  assert.ok(profiles.snapshotDate < asOf && asOf <= verifiedAt);
  assert.equal(new URL(sourceUrl).protocol, 'https:');
  const fleetConfig = require('../data/fleet-config.json');
  const { fleet, profiles: allProfiles, regions: demoRegions, rosterDate } = toFleet(profiles, undefined, fleetConfig);
  assert.deepEqual(fleet.map(({ hull }) => hull).sort(), [...fleetConfig.hulls].sort());
  assert.ok(hulls.every((hull) => allProfiles.some((profile) => profile.hull === hull)));
  const [firstHull] = fleetConfig.hulls;
  const reduced = toFleet(profiles, undefined, { ...fleetConfig, hulls: [firstHull] });
  assert.deepEqual(reduced.fleet.map(({ hull }) => hull), [firstHull]);
  assert.equal(reduced.profiles.length, allProfiles.length);
  checkDate(fleetConfig.countEvidence.asOf);
  checkDate(fleetConfig.countEvidence.reportDate);
  assert.equal(rosterDate, asOf);
  assert.deepEqual(demoRegions, []);
  assert.ok(fleet.every(({ demoStatus }) => demoStatus === 'unknown'));
  const records = publicRecords(history);
  const sources = new Map(sourceCatalogue.sources.map((source) => [source.id, source]));
  const mapped = historicalMarkers(records, regions, sources);
  const eligible = records.filter(({ hull, mapRegionId }) => hull && Object.hasOwn(regions, mapRegionId));
  assert.deepEqual(mapped.map(({ hull }) => hull), [...new Set(eligible.map(({ hull }) => hull))].sort());
  assert.ok(records.every(({ activityType }) => !activityType || activityTypes.includes(activityType)));
  for (const { bounds, name } of Object.values(regions)) {
    checkBilingual(name);
    const [[south, west], [north, east]] = bounds;
    assert.ok(south >= -85 && north <= 85 && north - south >= 10);
    assert.ok(west >= -180 && east <= 180 && east - west >= 10);
  }
  const ships = new Map(allProfiles.map((ship) => [ship.hull, ship]));
  assert.ok(shipMatches(ships.get('CVN-73'), 'George Washington'));
  const named = searchRecords(records, { query: 'George Washington' }, new Map(), ships);
  assert.ok(named.length > 0 && named.every(({ hull }) => hull === 'CVN-73'));
});

test('map uses the latest eligible event end per hull and corroborates the registered source', async () => {
  const { historicalMarkers, publicRecords } = await import('../archive.mjs');
  const regions = require('../data/history-regions.json');
  const sources = new Map(sourceCatalogue.sources.map((source) => [source.id, source]));
  const older = {
    id: 'older', hull: 'CVN-73', mapRegionId: 'western-pacific', eventDate: '2025-02-01',
    reportDate: '2025-04-19', sourceId: 'dvids', originalUrl: 'https://www.dvidshub.net/news/1/report',
    verification: { state: 'verified', verifiedAt: '2025-06-03' }
  };
  const newest = {
    ...older, id: 'newest', eventDate: '2025-01-01', eventEndDate: '2025-04-02', reportDate: '2025-04-02'
  };
  const laterPublication = { ...newest, id: 'later-publication', reportDate: '2025-04-03' };
  const cases = [
    older, newest, laterPublication, { ...newest, id: 'another-hull', hull: 'CVN-78' },
    { ...newest, id: 'no-region', eventEndDate: '2025-04-10', reportDate: '2025-04-10', mapRegionId: 'fabricated' },
    { ...newest, id: 'unreviewed', eventEndDate: '2025-04-10', reportDate: '2025-04-10', verification: { state: 'pending' } },
    { ...newest, id: 'unauthorized-host', eventEndDate: '2025-04-10', reportDate: '2025-04-10', originalUrl: 'https://example.org/report' },
    { ...newest, id: 'unknown-source', eventEndDate: '2025-04-10', reportDate: '2025-04-10', sourceId: 'unknown' },
    { ...newest, id: 'recent', eventEndDate: '2025-05-04', reportDate: '2025-05-04' }
  ];
  const approved = (list) => publicRecords({ ...history, records: list }, Date.parse('2025-08-01'));
  for (const ordered of [cases, [...cases].reverse()]) {
    assert.deepEqual(historicalMarkers(approved(ordered), regions, sources).map(({ id }) => id),
      ['later-publication', 'another-hull']);
  }
  assert.deepEqual(historicalMarkers(approved(cases), regions, new Map()), []);
});
