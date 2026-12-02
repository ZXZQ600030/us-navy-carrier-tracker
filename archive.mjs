const day = 86_400_000;

export const activityTypes = ['deployment', 'maintenance', 'overhaul', 'exercise', 'ceremony', 'portVisit', 'transition'];

export function toFleet(archive, demo) {
  return {
    fleet: archive.ships.filter(({ id }) => demo || archive.verifiedRoster.hulls.includes(id)).map(({ id, fields }) => ({
      ...Object.fromEntries(Object.entries(fields).map(([key, field]) => [key, field.value])),
      name: { zh: fields.nameZh.value, en: fields.nameEn.value },
      demoStatus: demo?.shipStatuses[id] ?? 'unknown',
      fields
    })),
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

export function groupRegions(records, catalogue) {
  const groups = new Map();
  for (const record of records) {
    if (!record.mapRegionId || !Object.hasOwn(catalogue, record.mapRegionId)) continue;
    if (!groups.has(record.mapRegionId)) {
      groups.set(record.mapRegionId, { id: record.mapRegionId, ...catalogue[record.mapRegionId], records: [] });
    }
    groups.get(record.mapRegionId).records.push(record);
  }
  return [...groups.values()];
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
