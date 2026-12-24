// Private records live in memory for this signed-in account. Live chat and
// permission checks always go through the server.
export const workspacePaths = {
  Dashboard: "dashboard", Tasks: "dashboard", Projects: "projects",
  Organization: "users", Employees: "users", "Intern Management": "users",
  Attendance: "attendance", "Leave Management": "leave",
  "Daily Work": "daily-work", Announcements: "announcements",
};

const cacheable = new Set([...Object.values(workspacePaths), "profile/overview", "repos"]
  .map(path => "/api/" + path));
const freshFor = 60000;
const records = new Map();
let owner;

export function clearWorkspaceCache() {
  records.clear();
  owner = undefined;
}

export function cachedRecord(path, token) {
  return token && token === owner ? records.get(path)?.value : undefined;
}

export function invalidateWorkspace(path) {
  const resource = path.split("/")[2];
  const affected = {
    projects: ["projects", "dashboard", "profile/overview", "repos"],
    tasks: ["dashboard", "profile/overview"], users: [...cacheable].map(p => p.slice(5)),
    profile: [...cacheable].map(p => p.slice(5)), announcements: ["announcements", "dashboard"],
    attendance: ["attendance", "dashboard"], leave: ["leave", "dashboard"],
    "daily-work": ["daily-work"], repos: ["repos"], chat: [], notifications: [],
  }[resource];
  if (!affected) return clearWorkspaceCache();
  for (const key of affected) records.delete("/api/" + key);
}

export function readWorkspace(path, token, fetchRecord, force = false) {
  if (!token || !cacheable.has(path)) return fetchRecord();
  if (token !== owner) {
    clearWorkspaceCache();
    owner = token;
  }
  let entry = records.get(path);
  if (!entry) {
    entry = {};
    records.set(path, entry);
  }
  if (entry.pending) return entry.pending;
  if (!force && Date.now() < entry.validUntil) return Promise.resolve(entry.value);
  entry.pending = fetchRecord().then(value => {
    if (records.get(path) !== entry && owner === token) {
      return readWorkspace(path, token, fetchRecord);
    }
    if (JSON.stringify(entry.value) !== JSON.stringify(value)) entry.value = value;
    entry.validUntil = Date.now() + freshFor;
    return entry.value;
  }).catch(error => {
    if (error.status === 403 && records.get(path) === entry) records.delete(path);
    throw error;
  }).finally(() => { entry.pending = undefined; });
  return entry.pending;
}
