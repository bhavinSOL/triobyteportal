import { useEffect, useState } from "react";
import { api } from "../api";

export default function AttendanceExport({ me, canSelect, permissions }) {
  const [employees, setEmployees] = useState([]);
  const [selected, setSelected] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [legacy, setLegacy] = useState(false);
  const [limited, setLimited] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [loading, setLoading] = useState(canSelect);

  useEffect(() => {
    if (!canSelect) return;
    const controller = new AbortController();
    setLoading(true);
    setError("");
    api("/api/attendance/export/employees", { signal: controller.signal })
      .catch(async err => {
        if (!import.meta.env.DEV || err.status !== 404 || controller.signal.aborted) throw err;
        const { employeeOptions } = await import("./localAttendanceExport");
        const rows = await employeeOptions(me, permissions, controller.signal);
        if (!controller.signal.aborted) setLegacy(true);
        return rows;
      })
      .then(rows => { if (!controller.signal.aborted) setEmployees(rows); })
      .catch(err => { if (!controller.signal.aborted) setError(err.message); })
      .finally(() => { if (!controller.signal.aborted) setLoading(false); });
    return () => controller.abort();
  }, [canSelect, attempt, me, permissions]);

  const employee = canSelect ? employees.find(row => String(row.id) === selected) : me;
  async function download(attendanceOnly = false) {
    if (!employee || busy) return;
    setBusy(true);
    setError("");
    try {
      let file;
      if (!legacy) {
        try {
          file = await api("/api/attendance/export/" + employee.id, { responseType: "blob" });
        } catch (err) {
          if (!import.meta.env.DEV || err.status !== 404) throw err;
          setLegacy(true);
        }
      }
      if (import.meta.env.DEV && !file) {
        const { localWorkbook } = await import("./localAttendanceExport");
        file = await localWorkbook(employee, me, permissions, attendanceOnly);
      }
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      const name = String(employee.employee_id || employee.id).replace(/[^a-zA-Z0-9_-]/g, "_");
      link.download = (attendanceOnly ? "daily-attendance-" : "attendance-") + name + ".xlsx";
      document.body.append(link);
      link.click();
      link.remove();
      setTimeout(() => URL.revokeObjectURL(url), 60000);
    } catch (err) {
      setLimited(Boolean(err.attendanceOnlyAvailable));
      setError(err.message || "Unable to download attendance logs.");
    }
    finally { setBusy(false); }
  }

  return <div className="attendanceExport">
    {canSelect && <label>Employee
      <select value={selected} onChange={e => { setSelected(e.target.value); setError(""); setLimited(false); }} disabled={busy || loading}>
        <option value="">{loading ? "Loading employees..." : "Select employee"}</option>
        {employees.map(row => <option key={row.id} value={row.id}>{row.full_name} ({row.employee_id || row.id})</option>)}
      </select>
    </label>}
    <button className="primary" type="button" onClick={() => download()} disabled={!employee || busy}>
      {busy ? "Preparing workbook..." : "Download logs (.xlsx)"}
    </button>
    {limited && <button type="button" disabled={busy} onClick={() => download(true)}>Download daily attendance only</button>}
    {error && <div role="alert">{error} {canSelect && !employees.length && <button type="button" onClick={() => setAttempt(n => n + 1)}>Retry</button>}</div>}
  </div>;
}

