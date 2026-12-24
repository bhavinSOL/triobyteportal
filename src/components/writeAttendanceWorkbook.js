import ExcelJS from "exceljs";
import { COMPANY_TIME_ZONE } from "../utils/dateTime";

const localDateTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: COMPANY_TIME_ZONE, year: "numeric", month: "2-digit", day: "2-digit",
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23",
});

function excelTimestamp(value) {
  if (!value) return null;
  const parts = Object.fromEntries(localDateTime.formatToParts(new Date(value)).map(p => [p.type, p.value]));
  return new Date(Date.UTC(+parts.year, +parts.month - 1, +parts.day, +parts.hour, +parts.minute, +parts.second));
}

function timeFraction(value) {
  if (!value) return null;
  const [hours, minutes, seconds = 0] = String(value).split(":").map(Number);
  return (hours * 3600 + minutes * 60 + seconds) / 86400;
}

export async function writeWorkbook(employee, attendance, sessions) {
  const book = new ExcelJS.Workbook();
  book.title = "Attendance - " + employee.full_name;
  function addSheet(title, columns) {
    const sheet = book.addWorksheet(title, { views: [{ state: "frozen", ySplit: 1 }] });
    sheet.columns = [["Employee ID", 18], ["Employee name", 30], ...columns].map(([header, width, numFmt]) => ({
      header, width, style: numFmt ? { numFmt } : {},
    }));
    sheet.getRow(1).font = { bold: true };
    sheet.autoFilter = { from: { row: 1, column: 1 }, to: { row: 1, column: sheet.columns.length } };
    return sheet;
  }
  const identity = [employee.employee_id, employee.full_name];
  const days = addSheet("Attendance", [["Work date", 16, "yyyy-mm-dd"], ["Check-in", 14, "hh:mm:ss"], ["Check-out", 14, "hh:mm:ss"], ["Status", 18]]);
  for (const row of attendance) {
    const date = row.work_date && new Date(String(row.work_date).slice(0, 10) + "T00:00:00Z");
    days.addRow([...identity, date, timeFraction(row.check_in), timeFraction(row.check_out), row.status]);
  }
  if (sessions !== null) {
    const log = addSheet("Login sessions", [["Session ID", 14], ["Login (IST)", 23, "yyyy-mm-dd hh:mm:ss"], ["Logout (IST)", 23, "yyyy-mm-dd hh:mm:ss"], ["Session status", 18]]);
    for (const row of sessions) log.addRow([...identity, row.id, excelTimestamp(row.login_at), excelTimestamp(row.logout_at), row.logout_at ? "Logged out" : "Open"]);
  }
  return new Blob([await book.xlsx.writeBuffer()], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" });
}

