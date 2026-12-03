const dayMs = 86_400_000;
const delay = 90 * dayMs;
const issuePath = /^https:\/\/news\.usni\.org\/(\d{4})\/(\d{2})\/(\d{2})\/usni-news-fleet-and-marine-tracker-[a-z0-9-]+\/?$/;

export function isoDay(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(value);
  return Number.isFinite(+parsed) && parsed.toISOString().slice(0, 10) === value;
}

export function validWeeklyDataset(data, now = Date.now()) {
  if (data.schemaVersion !== 1) return false;
  const issue = data.issue;
  if (issue === null) return true;
  if (!issue || typeof issue !== 'object' || typeof issue.reportUrl !== 'string') return false;
  const url = issue.reportUrl.match(issuePath);
  return isoDay(issue.reportDate) && isoDay(issue.updatedOn) &&
    url?.slice(1, 4).join('-') === issue.reportDate &&
    issue.reportDate <= issue.updatedOn && Date.parse(issue.updatedOn) <= now &&
    ['zh', 'en'].every((locale) => typeof issue.summary?.[locale] === 'string' && issue.summary[locale].trim()) &&
    Array.isArray(issue.regions) && issue.regions.every((entry) => entry &&
      /^CVN-\d{2,3}$/.test(entry.hull) && typeof entry.regionId === 'string' && isoDay(entry.eventDate));
}

export function weeklyRegions(issue, ships, regions, now = Date.now()) {
  if (!issue || !regions) return [];
  const cutoff = Math.floor(now / dayMs) * dayMs - delay;
  if (Date.parse(issue.reportDate) > cutoff) return [];
  const hulls = new Set(ships.map(({ hull }) => hull));
  return issue.regions.filter(({ hull, regionId, eventDate }) =>
    hulls.has(hull) && Object.hasOwn(regions, regionId) && Date.parse(eventDate) <= Date.parse(issue.reportDate));
}
