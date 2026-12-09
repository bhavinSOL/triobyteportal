import { useState } from "react";
import { hasPermission } from "../utils/navigation";

const columns = [
  ["name", "Project"], ["description", "Description"], ["lead_name", "Lead"],
  ["member_count", "Members"], ["start_date", "Start"], ["deadline", "Deadline"],
  ["status", "Status"], ["priority", "Priority"]
];

export default function ProjectsTable({ rows, onEdit, onNextPhase, movingId, permissions }) {
  const [query, setQuery] = useState("");
  const canEdit = Boolean(onEdit && hasPermission(permissions, "projects.edit"));
  const canAdvance = Boolean(onNextPhase && hasPermission(permissions, "projects.change_phase"));
  const term = query.trim().toLowerCase();
  const matches = rows.filter(project => columns.some(([key]) =>
    String(project[key] ?? "").toLowerCase().includes(term)
  ));

  if (!rows.length) return <div className="card empty">No projects available.</div>;

  return (
    <section aria-label="Project list" className="projectRecords">
      <label className="projectFilter">Filter projects
        <input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder="Project, lead or status" />
      </label>
      <div className="card tableWrap" tabIndex={0} role="region" aria-label="Project records">
        <table className="projectsTable">
          <thead><tr>
            {columns.map(([key, title]) => <th scope="col" key={key}>{title}</th>)}
            <th scope="col">Progress</th>
            {(canEdit || canAdvance) && <th scope="col">Actions</th>}
          </tr></thead>
          <tbody>
            {matches.map(project => {
              const progress = Math.max(0, Math.min(100, Number(project.progress) || 0));
              const completed = project.status === "Completed";
              return (
                <tr key={project.id}>
                  {columns.map(([key]) => <td key={key}>{String(project[key] ?? "–")}</td>)}
                  <td><div className="tableProgress">
                    <div className="tableProgressTop">{progress}%</div>
                    <div className="tableProgressTrack"><div className="tableProgressFill" style={{width: progress + "%"}} /></div>
                    {progress === 100 && <small>{completed ? "Final phase" : "Ready"}</small>}
                  </div></td>
                  {(canEdit || canAdvance) && <td><div className="projectActions">
                    {canEdit && <button type="button" className="secondary smallAction" onClick={() => onEdit(project)}>Edit</button>}
                    {canAdvance && !completed && <button type="button" className="primary smallAction"
                      disabled={progress < 100 || movingId === project.id} onClick={() => onNextPhase(project)}>
                      {movingId === project.id ? "Moving..." : "Next Phase"}
                    </button>}
                  </div></td>}
                </tr>
              );
            })}
            {!matches.length && <tr><td colSpan={columns.length + 1 + Number(canEdit || canAdvance)}>No matching projects.</td></tr>}
          </tbody>
        </table>
      </div>
    </section>
  );
}
