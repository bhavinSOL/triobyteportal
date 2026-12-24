import { api } from "../api";
import { hasPermission, normalizeRole } from "../utils/navigation";

function records(value) {
  if (!Array.isArray(value)) throw new Error("The portal returned an unexpected response. Please try again.");
  return value;
}

function sortEmployees(rows) {
  return rows.sort((a, b) => String(a.full_name).localeCompare(String(b.full_name)));
}

export async function employeeOptions(me, permissions, signal) {
  if (hasPermission(permissions, "employees.view")) {
    try {
      const directory = records(await api("/api/users", { signal }));
      return sortEmployees(directory.map(({ id, full_name, employee_id }) => ({ id, full_name, employee_id })));
    } catch (error) {
      if (error.status !== 403) throw error;
    }
  }
  const options = new Map([[String(me.id), me]]);
  for (const row of records(await api("/api/attendance", { signal }))) {
    if (row.user_id != null) options.set(String(row.user_id), { id: row.user_id, full_name: row.full_name, employee_id: row.employee_id });
  }
  return sortEmployees([...options.values()]);
}

function incomplete(message) {
  const error = new Error(message);
  error.attendanceOnlyAvailable = true;
  return error;
}

async function sessionRows(employee, self, canManage, permissions) {
  if (self || hasPermission(permissions, "message_monitoring.view")) {
    try {
      return records(await api("/api/logs")).filter(row => String(row.user_id) === String(employee.id));
    } catch (error) {
      if (error.status !== 403 && error.status !== 404) throw error;
    }
  }
  if (canManage && employee.employee_id) {
    try {
      const activity = records(await api("/api/activity"));
      if (activity.length >= 500) throw incomplete("The activity list is capped at 500 sessions. The updated backend is needed for a complete session export.");
      return activity.filter(row => String(row.employee_id) === String(employee.employee_id));
    } catch (error) {
      if (error.status !== 403 && error.status !== 404) throw error;
    }
  }
  throw incomplete("The connected backend does not provide full login history for this account. You can still download daily attendance.");
}

export async function localWorkbook(employee, me, permissions, attendanceOnly) {
  const self = String(employee.id) === String(me.id);
  const canManage = ["ADMIN", "CEO", "HR"].includes(normalizeRole(me.role)) && hasPermission(permissions, "attendance.manage");
  const attendance = records(await api("/api/attendance", { revalidate: true }))
    .filter(row => String(row.user_id) === String(employee.id));
  const sessions = !attendanceOnly && (self || canManage) ? await sessionRows(employee, self, canManage, permissions) : null;
  const { writeWorkbook } = await import("./writeAttendanceWorkbook");
  return writeWorkbook(employee, attendance, sessions);
}

