import { Fragment, useEffect, useRef, useState } from "react";
import { api } from "../api";
import { normalizeRole, hasPermission, hasAnyPermission } from "../utils/navigation";

import PortalIcon from "./PortalIcon";
import "./TaskList.css";

function assignmentIds(task) {
  if (Array.isArray(task.assignee_ids) && task.assignee_ids.length) return task.assignee_ids;
  const legacyId = task.assignee_id ?? task.assigned_to;
  return legacyId != null && Number(legacyId) > 0 && !(task.assignee_count > 1) ? [legacyId] : [];
}

const emptyForm = { title: "", description: "", assignee_ids: [], start_date: "", deadline: "", priority: "Medium" };

function DashboardTasks({ dashboard, me, onRefresh, permissions }) {
  const role = normalizeRole(me.role);
  const management = ["CEO", "ADMIN", "HR"].includes(role);
  const canEdit = hasPermission(permissions, "tasks.edit");
  const [filter, setFilter] = useState("All tasks");
  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState(null);
  const [editing, setEditing] = useState(null);
  const [recentNames, setRecentNames] = useState({});
  const [memberNames, setMemberNames] = useState({});
  const lookupProjects = [...new Set((dashboard.tasks || [])
    .filter(task => !task.assignee_names?.length && !recentNames[task.id] && assignmentIds(task).length)
    .map(task => Number(task.project_id)).filter(id => id > 0))].sort().join(",");
  useEffect(() => {
    if (!lookupProjects) return;
    let active = true;
    for (const projectId of lookupProjects.split(",")) {
      api("/api/projects/" + projectId).then(project => {
        const entries = (project.members || []).map(user => [user.id, user.full_name]);
        if (active) setMemberNames(previous => ({ ...previous, ...Object.fromEntries(entries) }));
      }).catch(() => {});
    }
    return () => { active = false; };
  }, [lookupProjects]);
  const memberRequest = useRef(0);
  const titleInput = useRef(null);
  const [projects, setProjects] = useState([]);
  const [members, setMembers] = useState([]);
  const [selectedProject, setSelectedProject] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [message, setMessage] = useState({ type: "", text: "" });
  const [saving, setSaving] = useState(false);
  
  useEffect(() => {
    if (message.type !== "success" || !message.text) return;
    const timer = window.setTimeout(() => {
      setMessage({ type: "", text: "" });
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [message.type, message.text]);

  const [form, setForm] = useState(emptyForm);

  function openForm(task = null) {
    memberRequest.current++;
    setEditing(task);
    setSelectedProject(task ? String(task.project_id) : "");
    setMembers([]);
    setForm(task ? {
      ...emptyForm, title: task.title, description: task.description || "", priority: task.priority || "Medium",
      start_date: task.start_date?.slice(0, 10) || "", deadline: task.deadline?.slice(0, 10) || ""
    } : emptyForm);
    setMessage({ type: "", text: "" });
    setShowForm(true);
    requestAnimationFrame(() => titleInput.current?.focus());
  }

  useEffect(() => {
    api("/api/projects").then((rows) => {
      setProjects(Array.isArray(rows) ? rows : []);
    }).catch(() => {});
  }, []);

  const leadProjectIds = new Set(
    projects.filter((p) => Number(p.lead_id) === Number(me.id)).map((p) => Number(p.id))
  );
  const canCreate = hasAnyPermission(permissions, ["tasks.create", "tasks.assign"]);

  async function chooseProject(id) {
    const request = ++memberRequest.current;
    setSelectedProject(id);
    setMembers([]);
    setForm((f) => ({ ...f, assignee_ids: [] }));
    if (!id) { setMembers([]); return; }
    try {
      const result = await api(`/api/projects/${id}`);
      if (request !== memberRequest.current) return;
      setMembers(Array.isArray(result.members) ? result.members : []);
    } catch (err) {
      if (request === memberRequest.current) setMessage({ type: "error", text: err.message || "Unable to load project members." });
    }
  }

  function toggleAssignee(id) {
    id = Number(id);
    setForm((f) => ({
      ...f,
      assignee_ids: f.assignee_ids.includes(id)
        ? f.assignee_ids.filter((x) => x !== id)
        : [...f.assignee_ids, id]
    }));
  }

  async function saveTask() {
    if (!form.title.trim() || (!editing && (!selectedProject || !form.assignee_ids.length))) {
      setMessage({ type: "error", text: editing ? "Task title is required." : "Project, task title, and at least one assignee are required." });
      return;
    }
    try {
      setSaving(true);
      setMessage({ type: "", text: "" });
      const { assignee_ids, ...details } = form;
      details.title = details.title.trim();
      if (editing) {
        await api(`/api/tasks/${editing.id}`, { method: "PUT", body: details });
      } else {
        const result = await api("/api/tasks", { method: "POST", body: { ...details, project_id: Number(selectedProject), assignee_ids } });
        if (result.task?.id) {
          const names = members.filter(user => assignee_ids.includes(Number(user.id))).map(user => user.full_name);
          setRecentNames(previous => ({ ...previous, [result.task.id]: names }));
        }
      }
      setMessage({ type: "success", text: editing ? "Task updated." : "Task created." });
      setShowForm(false);
      onRefresh();
      
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Unable to save task." });
    } finally {
      setSaving(false);
    }
  }

  async function updateProgress(task, progress) {
    try {
      await api(`/api/tasks/${task.id}/progress`, {
        method: "PUT",
        body: { progress: Number(progress) }
      });
      onRefresh();
      
    } catch (err) {
      setMessage({ type: "error", text: err.message || "Unable to update progress." });
    }
  }

  const rows = (dashboard.tasks || []).map(task => {
    const isAssigned = task.my_progress != null;
    const progress = Math.min(100, Math.max(0, Number(isAssigned ? task.my_progress : task.overall_progress) || 0));
    const ids = assignmentIds(task);
    const resolved = ids.map(id => String(id) === String(me.id) ? me.full_name : memberNames[id]);
    const names = task.assignee_names?.length ? task.assignee_names
      : recentNames[task.id] || (resolved.every(Boolean) ? resolved : []);
    const assignedTo = names?.length ? names.join(", ")
      : isAssigned && Number(task.assignee_count) === 1 ? me.full_name
      : Number(task.assignee_count) === 0 && !ids.length ? "Unassigned" : "Names unavailable";
    const status = (isAssigned ? task.my_status : task.status) || "—";
    const group = progress >= 100 ? "Completed" : progress > 0 ? "In progress" : "Not started";
    return { task, progress, status, assignedTo, isAssigned, group };
  });
  const counts = { "All tasks": rows.length, "Not started": 0, "In progress": 0, "Completed": 0 };
  for (const row of rows) counts[row.group]++;
  const term = query.trim().toLowerCase();
  const visible = rows.filter(({ task, group, assignedTo }) =>
    (filter === "All tasks" || filter === group) &&
    [task.title, task.project_name, assignedTo].some(value => value?.toLowerCase().includes(term)));


  return (
    <div className="dashboardTasks">
      <div className="taskOverview" aria-label="Filter tasks by progress">
        {Object.entries(counts).map(([label, count], index) => (
          <button type="button" key={label} aria-pressed={filter === label}
            onClick={() => setFilter(label)}>
            <span>{label}</span><strong>{count}</strong>
            <PortalIcon name={["Tasks", "Calendar", "Attendance", "Daily Work"][index]} size={23} />
          </button>
        ))}
      </div>
      <div className="taskToolbar">
        <label className="taskSearch"><PortalIcon name="Search" size={16} />
          <input type="search" aria-label="Search tasks by title, project or assignee" placeholder="Search tasks or people" value={query} onChange={e => setQuery(e.target.value)} />
        </label>
        {canCreate && (
          <button className="primary" disabled={saving} onClick={() => showForm ? setShowForm(false) : openForm()}>
            {showForm ? "Close" : "+ Create Task"}
          </button>
        )}
      </div>

      {message.text && <div className={`formMessage ${message.type}`}>{message.text}</div>}

      {showForm && (
        <div className="card taskCreatePanel">
          <h3>{editing ? "Edit Task" : "Create Task"}</h3>
          <div className="projectFormGrid">
            <label className="modalField"><span>Project *</span>
              {editing ? <span>{editing.project_name || "—"}</span> : <select value={selectedProject} onChange={(e) => chooseProject(e.target.value)}>
                <option value="">Select project</option>
                {projects.filter((p) => hasPermission(permissions, "tasks.create") || hasPermission(permissions, "tasks.assign")).map((p) => (
                  <option key={p.id} value={p.id}>{p.name}</option>
                ))}
              </select>}
            </label>
            <label className="modalField"><span>Priority</span>
              <select value={form.priority} onChange={(e) => setForm((f) => ({ ...f, priority: e.target.value }))}>
                <option>Low</option><option>Medium</option><option>High</option><option>Critical</option>
              </select>
            </label>
            <label className="modalField"><span>Start Date</span>
              <input type="date" value={form.start_date} onChange={(e) => setForm((f) => ({ ...f, start_date: e.target.value }))} />
            </label>
            <label className="modalField"><span>Deadline</span>
              <input type="date" value={form.deadline} onChange={(e) => setForm((f) => ({ ...f, deadline: e.target.value }))} />
            </label>
          </div>
          <label className="modalField"><span>Task Title *</span>
            <input ref={titleInput} value={form.title} onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))} placeholder="Enter task title" />
          </label>
          <label className="modalField"><span>Description</span>
            <textarea value={form.description} onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))} placeholder="Describe the work to be done" />
          </label>
          {!editing && <div className="projectMembers">
            <div className="projectMembersHead"><div><span>Assign To *</span><small>{form.assignee_ids.length} selected</small></div></div>
            <div className="memberChecklist">
              {members.map((user) => (
                <label className="memberCheck" key={user.id}>
                  <input type="checkbox" checked={form.assignee_ids.includes(Number(user.id))} onChange={() => toggleAssignee(user.id)} />
                  <span><b>{user.full_name}</b><small>{user.employee_id || "–"} · {user.role}</small></span>
                </label>
              ))}
              {selectedProject && !members.length && <p className="memberLoading">No project members available.</p>}
            </div>
          </div>}
          <div className="taskFormActions">
            <button className="primary" onClick={saveTask} disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create Task"}</button>
            {editing && <button type="button" className="secondary" disabled={saving} onClick={() => setShowForm(false)}>Cancel</button>}
          </div>
        </div>
      )}

      {visible.length === 0 ? <p role="status">{rows.length ? "No matching tasks." : "No tasks to show."}</p> : (
        <div className="allocatedTasks">
          <table aria-label="Allocated tasks">
            <thead><tr>
              <th scope="col">Task</th>
              <th scope="col" className="taskWide">Assigned to</th>
              <th scope="col" className="taskWide">Status</th>
              <th scope="col" className="taskWide">Deadline</th>
              <th scope="col" className="taskAction">Details</th>
            </tr></thead>
            <tbody>{visible.map(({ task, progress, status, assignedTo, isAssigned, group }) => {
              const progressMeter = (
                <span className="taskRowMeter">
                  <progress max={100} value={progress} aria-label={`${isAssigned ? "My progress" : "Overall progress"} for ${task.title}`} />
                  <span aria-hidden="true">{progress}%</span>
                </span>
              );
              const expanded = expandedId === task.id;
              const detailsId = `task-details-${task.id}`;
              return (
                <Fragment key={task.id}>
                  <tr className={expanded ? "taskSelected" : ""}>
                    <td>
                      <strong className="taskRowTitle">{task.title}</strong>
                      <small className="taskProject">{task.project_name}</small>
                      <span className="taskPhoneAssignee">Assigned to · {assignedTo}{progressMeter}</span>
                    </td>
                    <td className="taskWide">{assignedTo}</td>
                    <td className="taskWide"><span className="taskState" data-group={group}>{status}</span>{progressMeter}</td>
                    <td className="taskWide">{task.deadline?.slice(0, 10) || "—"}</td>
                    <td className="taskAction">
                      <button type="button" className="taskDisclosure" aria-expanded={expanded} aria-controls={detailsId}
                        aria-label={`${expanded ? "Hide" : "View"} details for ${task.title}`}
                        onClick={() => setExpandedId(expanded ? null : task.id)}>
                        {expanded ? "Hide" : "View"} <span aria-hidden="true">{expanded ? "−" : "+"}</span>
                      </button>
                    </td>
                  </tr>
                  <tr id={detailsId} hidden={!expanded} className="taskDetailRow"><td colSpan={5}>
                    {expanded && <section aria-label={`Details for ${task.title}`} className="taskDetails">
                      <h3>Description</h3>
                      <p>{task.description?.trim() || "No description added."}</p>
                      <dl>
                        <div><dt>Project</dt><dd>{task.project_name || "—"}</dd></div>
                        <div><dt>Assigned by</dt><dd>{task.assigned_by_name || "—"}</dd></div>
                        <div><dt>Priority</dt><dd>{task.priority || "—"}</dd></div>
                        <div><dt>Start date</dt><dd>{task.start_date?.slice(0, 10) || "—"}</dd></div>
                        <div><dt>Deadline</dt><dd>{task.deadline?.slice(0, 10) || "—"}</dd></div>
                        <div><dt>Status</dt><dd>{status}</dd></div>
                        <div><dt>{isAssigned ? "My progress" : "Overall progress"}</dt><dd>
                          {isAssigned && hasPermission(permissions, "tasks.update_progress") ? (
                            <select aria-label={`My progress for ${task.title}`} value={progress} onChange={e => updateProgress(task, e.target.value)}>
                              {[...new Set([progress,0,10,20,30,40,50,60,70,80,90,100])].sort((a,b) => a-b).map(v => <option key={v} value={v}>{v}%</option>)}
                            </select>
                          ) : <span>{progress}%</span>}
                          {!isAssigned && <small> · {task.completed_count || 0}/{task.assignee_count || 0} completed</small>}
                        </dd></div>
                      </dl>
                      {canEdit && (management || leadProjectIds.has(Number(task.project_id))) &&
                        <button type="button" className="secondary" disabled={saving} onClick={() => openForm(task)}>Edit task</button>}
                    </section>}
                  </td></tr>
                </Fragment>
              );
            })}</tbody>
          </table>
        </div>
      )}
    </div>
  );
}

export default DashboardTasks;

