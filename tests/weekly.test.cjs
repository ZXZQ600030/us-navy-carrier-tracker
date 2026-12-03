const assert = require('node:assert/strict');
const test = require('node:test');
const fleet = require('../data/base-fleet.json');
const profiles = require('../data/profiles.json');
const config = require('../data/fleet-config.json');
const catalogue = require('../data/map-regions.json');

test('the fixed fleet copies the approved names, class, port and dates only', () => {
  assert.deepEqual(fleet.ships.map(({ hull }) => hull), config.hulls);
  for (const ship of fleet.ships) {
    const { fields } = profiles.ships.find(({ id }) => id === ship.hull);
    assert.deepEqual(ship, {
      hull: fields.hull.value, name: { zh: fields.nameZh.value, en: fields.nameEn.value },
      class: fields.class.value, homePort: fields.homePort.state === 'verified' ? fields.homePort.value : null,
      commissioned: fields.commissioned.value,
    });
  }
});

test('only the current issue can supply map entries after the full 90-day delay', async () => {
  const { validWeeklyDataset, weeklyRegions } = await import('../weekly.mjs');
  const now = Date.parse('2026-12-03');
  const delayed = {
    reportDate: '2026-09-04', updatedOn: '2026-12-03',
    reportUrl: 'https://news.usni.org/2026/09/04/usni-news-fleet-and-marine-tracker-test-only',
    summary: { zh: '测试', en: 'Test fixture' },
    regions: [{ hull: 'CVN-68', regionId: 'western-pacific', eventDate: '2026-09-04' }],
  };
  const candidate = { schemaVersion: 1, issue: delayed };
  assert.ok(validWeeklyDataset(candidate, now));
  assert.equal(validWeeklyDataset({ ...candidate, issue: { ...delayed, reportDate: '2026-09-03' } }, now), false);
  assert.equal(validWeeklyDataset({ ...candidate, issue: { ...delayed, updatedOn: '2026-11-31' } }, now), false);
  assert.deepEqual(weeklyRegions(delayed, fleet.ships, catalogue, now - 1), []);
  assert.deepEqual(weeklyRegions(delayed, fleet.ships, catalogue, now), delayed.regions);
  assert.deepEqual(weeklyRegions({ ...delayed, regions: [] }, fleet.ships, catalogue, now), []);
  assert.deepEqual(weeklyRegions(null, fleet.ships, catalogue, now), []);
});
