import { hasPermission } from "../utils/navigation";
import RecordDirectory from "./RecordDirectory";

const fields = [["Description","description"],["Lead","lead_name"],["Members","member_count"],
  ["Start date","start_date"],["Deadline","deadline"],["Status","status"],["Priority","priority"]];
const progress = row => Math.max(0, Math.min(100, Number(row.progress) || 0));
const phase = row => String(row.status || "").trim().toLowerCase();

export default function ProjectsTable({ rows, onEdit, onNextPhase, movingId, permissions }) {
  const canEdit = onEdit && hasPermission(permissions, "projects.edit");
  const canAdvance = onNextPhase && hasPermission(permissions, "projects.change_phase");
  return <RecordDirectory title="Projects" icon="Projects" rows={rows} nameKey="name"
    subtitle={row => [row.lead_name, row.status].filter(Boolean).join(" · ")}
    filters={[
      ["Active", row => ["active","in progress"].includes(phase(row))],
      ["On hold", row => phase(row) === "on hold"],
      ["Completed", row => phase(row) === "completed"]
    ]}
    columns={[
      ["Lead", row => row.lead_name],
      ["Status", row => <span className="directoryBadge">{row.status || "—"}</span>],
      ["Deadline", row => row.deadline?.slice(0, 10)],
      ["Progress", row => <span className="taskRowMeter"><progress max={100} value={progress(row)} aria-label={`Progress for ${row.name}`} />{progress(row)}%</span>]
    ]}
    details={row => [...fields.map(([label,key]) => [label,row[key]]), ["Progress",progress(row) + (progress(row) === 100 ? (phase(row) === "completed" ? "% · Final phase" : "% · Ready for next phase") : "%")]]}
    actions={row => <div className="projectActions">
      {canEdit && <button type="button" className="secondary smallAction" onClick={() => onEdit(row)}>Edit</button>}
      {canAdvance && phase(row) !== "completed" && <button type="button" className="primary smallAction"
        disabled={progress(row) < 100 || movingId === row.id} onClick={() => onNextPhase(row)}>
        {movingId === row.id ? "Moving..." : "Next Phase"}
      </button>}
    </div>}
  />;
}

