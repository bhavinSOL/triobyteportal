import { Fragment, useId, useState } from "react";
import PortalIcon from "./PortalIcon";

export default function RecordDirectory({ title, rows, nameKey, subtitle, columns, filters, details, actions, icon }) {
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("All");
  const [openId, setOpenId] = useState(null);
  const prefix = useId();
  const choices = [["All", () => true], ...filters];
  const term = query.trim().toLowerCase();
  const matches = choices.find(([label]) => label === filter)?.[1] || choices[0][1];
  const visible = rows.filter(row => matches(row) && (!term ||
    [row[nameKey], subtitle(row), ...details(row).map(([, value]) => value)]
      .some(value => String(value ?? "").toLowerCase().includes(term))));

  return <section className="recordDirectory" aria-label={title}>
    <div className="taskOverview" role="group" aria-label={`Filter ${title.toLowerCase()}`}>
      {choices.map(([label, test]) => <button key={label} type="button" aria-pressed={label === filter}
        onClick={() => setFilter(label)}>
        <span>{label === "All" ? `All ${title.toLowerCase()}` : label}</span>
        <strong>{rows.filter(test).length}</strong><PortalIcon name={icon} size={22} />
      </button>)}
    </div>
    <div className="taskToolbar">
      <label className="taskSearch"><PortalIcon name="Search" size={16} />
        <input type="search" aria-label={`Search ${title.toLowerCase()}`} placeholder={`Search ${title.toLowerCase()}`}
          value={query} onChange={event => setQuery(event.target.value)} />
      </label>
      <small aria-live="polite">{visible.length} of {rows.length}</small>
    </div>
    <div className="allocatedTasks directoryTable">
      <table aria-label={title}><thead><tr>
        <th scope="col">Name</th>
        {columns.map(([label]) => <th key={label} className="taskWide" scope="col">{label}</th>)}
        <th className="taskAction" scope="col">Details</th>
      </tr></thead><tbody>
        {visible.map(row => {
          const open = openId === row.id;
          const target = `${prefix}-record-${row.id}`;
          return <Fragment key={row.id}>
            <tr className={open ? "taskSelected" : ""}>
              <td><strong className="taskRowTitle">{row[nameKey] || "—"}</strong><small className="directorySubtitle">{subtitle(row)}</small></td>
              {columns.map(([label, render]) => <td key={label} className="taskWide">{render(row) ?? "—"}</td>)}
              <td className="taskAction"><button type="button" className="taskDisclosure" aria-expanded={open}
                aria-label={`${open ? "Hide" : "View"} details for ${row[nameKey]}`} aria-controls={target}
                onClick={() => setOpenId(open ? null : row.id)}>{open ? "Hide −" : "View +"}</button></td>
            </tr>
            <tr hidden={!open} id={target} className="taskDetailRow"><td colSpan={columns.length + 2}>
              {open && <div className="taskDetails"><dl>{details(row).map(([label,value]) =>
                <div key={label}><dt>{label}</dt><dd>{value ?? "—"}</dd></div>)}</dl>
                {actions?.(row)}
              </div>}
            </td></tr>
          </Fragment>;
        })}
        {!visible.length && <tr className="taskDetailRow"><td colSpan={columns.length + 2}><p className="directoryEmpty">{rows.length ? "No matches for these filters." : `No ${title.toLowerCase()} available.`}</p></td></tr>}
      </tbody></table>
    </div>
  </section>;
}

