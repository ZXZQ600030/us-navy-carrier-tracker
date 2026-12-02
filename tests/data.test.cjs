const assert = require('node:assert/strict');
const test = require('node:test');
const data = require('../data/fleet.json');
const basemap = require('../data/basemap.json');

const statuses = ['deployed', 'training', 'maintenance', 'port', 'unknown'];

function checkDate(value) {
  assert.match(value, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(new Date(value).toISOString().slice(0, 10), value);
}

function checkBilingual(record) {
  assert.match(record.zh, /\p{Script=Han}/u);
  assert.match(record.en, /[A-Za-z]/);
}

test('demonstration roster lists the 11 distinct CVNs in the dated snapshot', () => {
  assert.equal(data.mode, 'demo');
  checkDate(data.rosterDate);
  checkDate(data.demoStatusDate);
  const expectedHulls = Array.from({ length: 11 }, (_, index) => `CVN-${index + 68}`);
  assert.deepEqual(data.fleet.map(({ hull }) => hull).sort(), expectedHulls);
  for (const ship of data.fleet) {
    checkBilingual(ship.name);
    checkBilingual(ship.homePort);
    checkDate(ship.commissioned);
    assert.ok(ship.commissioned <= data.rosterDate);
    assert.equal(ship.class, ship.hull === 'CVN-78' ? 'ford' : 'nimitz');
    assert.equal(ship.profileSource, `https://www.nvr.navy.mil/SHIPDETAILS/SHIPSDETAIL_${ship.hull.replace('-', '_')}.HTML`);
  }
});

test('all five simulated statuses have a fleet entry', () => {
  assert.deepEqual([...new Set(data.fleet.map(({ demoStatus }) => demoStatus))].sort(), [...statuses].sort());
  assert.ok(data.fleet.every((ship) => !('location' in ship) && !('track' in ship)));
});

test('dated region examples use broad areas without associating any individual ship', () => {
  assert.equal(new Set(data.regions.map(({ id }) => id)).size, data.regions.length);
  assert.ok(data.regions.length > 0);
  for (const region of data.regions) {
    assert.deepEqual(Object.keys(region).sort(), ['bounds', 'id', 'name', 'period']);
    checkBilingual(region.name);
    const [start, end] = region.period.split('/');
    for (const month of [start, end]) checkDate(`${month}-01`);
    assert.ok(start <= end && end < data.rosterDate.slice(0, 7));
    const [[south, west], [north, east]] = region.bounds;
    assert.ok(south >= -85 && north <= 85 && north - south >= 10);
    assert.ok(west >= -180 && east <= 180 && east - west >= 10);
  }
});

test('land polygons are split at the date line, preventing false lines across oceans', () => {
  assert.equal(basemap.land.type, 'FeatureCollection');
  assert.equal(basemap.borders.type, 'MultiLineString');
  const features = basemap.land.features.flatMap(({ geometry }) => geometry.coordinates);
  const rings = features.flat();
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
