import List from "./List";
import PortalIcon from "./PortalIcon";
import WorkspaceWave from "./WorkspaceWave";

const dayFormat = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "long", day: "numeric", month: "long" });

function TaskChart({ tasks }) {
  const counts = new Map();
  for (const task of tasks) {
    const status = task.status?.trim() || "Unspecified";
    counts.set(status, (counts.get(status) || 0) + 1);
  }
  const colors = ["var(--primary)", "var(--chart-teal)", "var(--chart-violet)", "var(--muted)"];
  const sorted = [...counts].sort((a,b) => b[1] - a[1]);
  const groups = sorted.slice(0,3);
  if (sorted.length > 3) groups.push(["Other", sorted.slice(3).reduce((n, entry) => n + entry[1], 0)]);
  let offset = 0;
  return <section className="analyticsCard"><h3>Task distribution</h3>
    {tasks.length ? <div className="completionChart">
      <div className="taskRing"><svg aria-hidden="true" viewBox="0 0 100 100">
        {groups.map(([label,count], i) => {
          const length = count * 100 / tasks.length;
          const start = offset; offset += length;
          return <circle key={label} cx="50" cy="50" r="42" pathLength="100" fill="none" stroke={colors[i]}
            strokeWidth="12" strokeDasharray={length + " " + (100-length)} strokeDashoffset={-start} transform="rotate(-90 50 50)"><title>{label}: {count}</title></circle>;
        })}
      </svg><span><b>{tasks.length}</b>Tasks</span></div>
      <ul className="chartLegend">{groups.map(([label,count],i) => <li key={label}>
        <i style={{background:colors[i]}} /><span>{label}</span><b>{count}</b>
      </li>)}</ul>
    </div> : <p className="dashboardEmpty">No tasks in this workspace yet.</p>}
  </section>;
}

export default function WorkspaceDashboard({ dashboard = {}, me, pages, navigate }) {
  const projects = dashboard.projects || [];
  const tasks = dashboard.tasks || [];
  const announcements = dashboard.announcements || [];
  const progressRows = projects.filter(p => p.progress != null && Number.isFinite(Number(p.progress))).slice(0,4);
  const firstName = me.full_name?.trim().split(/\s+/)[0];
  return <div className="workspaceDashboard">
    <section className="welcomeBand">
      <WorkspaceWave />
      <div><time>{dayFormat.format(new Date())}</time><h2>Welcome back{firstName ? ", " + firstName : ""}.</h2>
        <p>{[me.designation || me.role, me.department].filter(Boolean).join(" · ")}</p>
        <div className="welcomeLinks">{["Tasks","Calendar"].filter(p => pages.includes(p)).map(p =>
          <button type="button" key={p} onClick={() => navigate(p)}><PortalIcon name={p} size={14} />{p === "Tasks" ? "View tasks" : "Open calendar"}</button>)}</div>
      </div>
    </section>
    <div className="workspaceMetrics">{[
      ["Employees","Team members",dashboard.stats?.team],["Projects","Projects",dashboard.stats?.projects],["Tasks","Tasks",dashboard.stats?.tasks]
    ].map(([icon,label,value]) => <div className="metricTile" key={label}><span className="metricSymbol"><PortalIcon name={icon} size={21} /></span>
      <div><span>{label}</span><b>{value ?? "–"}</b></div></div>)}</div>
    <div className="dashboardAnalytics"><section className="analyticsCard"><h3>Project progress</h3>
      {progressRows.length > 0 ? <ul className="progressPlot">{progressRows.map(p => {
        const progress = Math.max(0,Math.min(100,Number(p.progress)));
        return <li key={p.id} title={p.name + ": " + progress + "%"}><div><span>{p.name}</span><b>{progress}%</b></div>
          <progress max="100" value={progress} aria-label={p.name} /></li>;
      })}</ul> : <p className="dashboardEmpty">No project progress recorded yet.</p>}
    </section><TaskChart tasks={tasks} /></div>
    <section className="dashboardRecords"><h3>Project directory</h3><List rows={projects} fields={["name","deadline","status","progress"]} /></section>
    <section className="dashboardRecords"><h3>Announcements</h3><List rows={announcements} fields={["title","content","body"].filter(key => announcements.some(a => a[key] != null))} /></section>
  </div>;
}
