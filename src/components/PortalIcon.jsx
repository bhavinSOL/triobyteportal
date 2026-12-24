// Small filled and outlined symbols shared by the sidebar and utility controls.
const drawings = {
  Dashboard: "M3 3h7v8H3z M14 3h7v5h-7z M3 15h7v6H3z M14 12h7v9h-7z",
  Projects: "M3 7V5h7l2 3h9v12H3z",
  Tasks: "M4 6l2 2 3-4 M12 6h8 M4 13l2 2 3-4 M12 13h8 M5 20h15",
  Calendar: "M3 6h18v15H3z M3 10h18 M8 3v6 M16 3v6",
  Chat: "M3 4h18v13H9l-6 4z M7 9h10 M7 13h6",
  Employees: "M9 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M2 21c0-8 14-8 14 0 M16 5a3 3 0 0 1 0 6 M18 15q4 0 4 5",
  Attendance: "M12 3a9 9 0 1 1 0 18 9 9 0 0 1 0-18z M12 7v5l3 2",
  Organization: "M9 3h6v5H9z M12 8v4 M5 16v-4h14v4 M2 16h6v5H2z M16 16h6v5h-6z",
  Profile: "M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8z M4 21c0-9 16-9 16 0",
  Settings: "M3 6h5m5 0h8 M3 17h10m5 0h3 M8 3v6h5V3z M13 14v6h5v-6z",
  Announcements: "M4 9h6l9-5v15l-9-5H4z M7 14l2 6h3",
  "Message Monitoring": "M2 12q10-14 20 0-10 14-20 0z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6z",
  "Code Management": "M8 7l-5 5 5 5 M16 7l5 5-5 5 M14 4l-4 16",
  "Daily Work": "M5 3h14v18H5z M8 8h8 M8 12h8 M8 16h5",
  Search: "M10 3a7 7 0 1 0 0 14 7 7 0 0 0 0-14z M15 15l6 6",
  Notifications: "M4 17h16l-2-4V9a6 6 0 0 0-12 0v4z M10 20q2 3 4 0",
  "Hide password": "M3 3l18 18 M3 10q3-4 5-5 M11 5q6-2 11 7l-3 4 M15 18Q9 22 2 12 M10 10a3 3 0 0 0 4 4",
  Help: "M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z M9 9c0-4 7-4 6 0 0 2-3 2-3 5 M12 17h.01",
  Back: "M14 5l-7 7 7 7",
  Attach: "M8 14l7.5-7.5a2.1 2.1 0 0 1 3 3L10 18a4 4 0 0 1-5.7-5.7l9-9",
  Microphone: "M9 6a3 3 0 0 1 6 0v6a3 3 0 0 1-6 0z M5 11v1a7 7 0 0 0 14 0v-1 M12 19v3 M8 22h8",
  Stop: "M6 6h12v12H6z",
  Menu: "M4 6h16 M4 12h16 M4 18h16",
};
drawings["Show password"] = drawings["Message Monitoring"];
drawings["Intern Management"] = drawings.Employees;
drawings["Leave Management"] = drawings.Calendar;

export default function PortalIcon({ name, size = 18 }) {
  return <svg className="portalGlyph" aria-hidden="true" width={size} height={size} viewBox="0 0 24 24" fill="none"
    stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round"><path d={drawings[name]} /></svg>;
}
