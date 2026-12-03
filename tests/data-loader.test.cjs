const assert = require('node:assert/strict');
const test = require('node:test');
const { readdirSync } = require('node:fs');

test('standalone data matches the runtime schema and never falls back to network', async () => {
  const { loadDataset } = await import('../data-loader.mjs');
  const embedded = Object.fromEntries(readdirSync('data').filter((name) => name.endsWith('.json'))
    .map((name) => [name.slice(0, -5), require('../data/' + name)]));
  const fetchResource = () => assert.fail('standalone must not fetch data');
  for (const [name, dataset] of Object.entries(embedded)) {
    assert.equal(await loadDataset(name, { embedded, fetchResource }), dataset);
  }
  await assert.rejects(loadDataset('profiles', { embedded: {}, fetchResource }),
    /profiles\.json: Missing embedded dataset/);
});

test('network data reports the relative asset path for HTTP, JSON and schema failures', async () => {
  const { loadDataset } = await import('../data-loader.mjs');
  const fetchResource = (response) => async (path) => {
    assert.equal(path, './data/updates.json');
    return response;
  };
  await assert.rejects(loadDataset('updates', { fetchResource: fetchResource(new Response('', { status: 503 })) }),
    /updates\.json: HTTP 503/);
  await assert.rejects(loadDataset('updates', { fetchResource: fetchResource(new Response('{')) }),
    error => error.cause instanceof SyntaxError && error.message.startsWith('./data/updates.json:'));
  await assert.rejects(loadDataset('updates', { fetchResource: fetchResource(Response.json({ entries: [{}] })) }),
    /updates\.json: Invalid dataset structure/);
});

test('map scope accepts legacy data without a batch but rejects malformed scope', async () => {
  const { loadDataset } = await import('../data-loader.mjs');
  const { latestWorkBatch, ...legacy } = require('../data/archive-status.json');
  await loadDataset('archive-status', { embedded: { 'archive-status': legacy } });
  await assert.rejects(loadDataset('archive-status', {
    embedded: { 'archive-status': { ...legacy, latestWorkBatch: { ...latestWorkBatch, hulls: ['CVN-68', 'CVN-68'] } } }
  }), /Invalid dataset structure/);
});
