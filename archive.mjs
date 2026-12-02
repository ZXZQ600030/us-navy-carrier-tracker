const day = 86_400_000;

export const activityTypes = ['deployment', 'maintenance', 'overhaul', 'exercise', 'ceremony', 'portVisit', 'transition'];

export function toFleet(archive, demo) {
  const profiles = archive.ships.map(({ id, fields }) => ({
    ...Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])),
    name: { zh: fields.nameZh.value, en: fields.nameEn.value },
    demoStatus: demo?.shipStatuses[id] ?? 'unknown',
    fields
  }));
  return {
    profiles,
    fleet: profiles.filter(({ hull }) => demo || archive.verifiedRoster.hulls.includes(hull)),
    rosterDate: demo ? archive.snapshotDate : archive.verifiedRoster.asOf,
    freshnessDays: archive.freshnessDays,
    demoStatusDate: demo?.statusDate,
    regions: demo?.regions ?? []
  };
}

export function isStale(date, maxDays, now = Date.now()) {
  return Boolean(date) && now - Date.parse(date) >= maxDays * day;
}

export function publicRecords(archive, now = Date.now()) {
  const cutoff = now - Math.max(90, archive.minimumDelayDays) * day;
  return archive.records.filter((record) =>
    record.verification.state === 'verified' && Date.parse(record.reportDate) <= Date.parse(record.verification.verifiedAt) &&
    Date.parse(record.verification.verifiedAt) <= now &&
    Boolean(record.sourceId) && /^https:\/\//.test(record.originalUrl ?? '') &&
    Date.parse(record.eventDate) <= Date.parse(record.eventEndDate ?? record.eventDate) &&
    Date.parse(record.eventEndDate ?? record.eventDate) <= Date.parse(record.reportDate) &&
    [record.eventDate, record.eventEndDate ?? record.eventDate, record.reportDate]
      .every((date) => Date.parse(date) <= cutoff)
  );
}

export function demoRecords(regions) {
  return regions.map(({ id, name, period }) => {
    const [start, end] = period.split('/');
    const last = new Date(Date.parse(end + '-01'));
    last.setUTCMonth(last.getUTCMonth() + 1, 0);
    return {
      id, title: name, region: name, eventDate: start + '-01', eventEndDate: last.toISOString().slice(0, 10),
      reportDate: null, sourceId: null, originalUrl: null, verification: { state: 'demo', verifiedAt: null }
    };
  });
}

export function shipMatches(ship, query) {
  const haystack = [ship.hull, ship.name?.zh, ship.name?.en].filter(Boolean).join(' ').toLowerCase();
  return haystack.includes(query.trim().toLowerCase());
}

export function searchRecords(records, { query, from, to }, sources, ships = new Map()) {
  const needle = query.trim().toLowerCase();
  return records.filter((record) => {
    const source = sources.get(record.sourceId);
    const ship = ships.get(record.hull);
    const searchable = [record.hull, ship?.name?.zh, ship?.name?.en, record.title?.zh, record.title?.en, record.region?.zh, record.region?.en,
      source?.name.zh, source?.name.en].filter(Boolean).join(' ').toLowerCase();
    return searchable.includes(needle) &&
      (!from || (record.eventEndDate ?? record.eventDate) >= from) && (!to || record.eventDate <= to);
  }).sort((first, second) => second.eventDate.localeCompare(first.eventDate));
}

export function historicalMarkers(records, catalogue, preferredId) {
  const eligible = records.filter(({ hull, mapRegionId }) => hull && Object.hasOwn(catalogue, mapRegionId));
  eligible.sort((a, b) =>
    Number(b.id === preferredId) - Number(a.id === preferredId) ||
    (b.eventEndDate ?? b.eventDate).localeCompare(a.eventEndDate ?? a.eventDate) ||
    b.reportDate.localeCompare(a.reportDate) || a.id.localeCompare(b.id));
  const byHull = new Map();
  for (const record of eligible) {
    if (!byHull.has(record.hull)) byHull.set(record.hull, record);
  }
  return [...byHull.values()].sort((a, b) => a.hull.localeCompare(b.hull));
}
