import { useEffect, useRef, useState } from "react";
import PortalIcon from "./PortalIcon";

const clock = new Intl.DateTimeFormat("en-IN", { timeZone: "Asia/Kolkata", weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" });

export default function HeaderUtilities() {
  const [now, setNow] = useState(() => new Date());
  const help = useRef(null);
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000);
    return () => clearInterval(timer);
  }, []);
  return <>
    <time className="workClock" dateTime={now.toISOString()} title="India Standard Time">{clock.format(now)} IST</time>
    <button type="button" className="headerIconButton" aria-label="Workspace help" title="Workspace help" onClick={() => help.current.showModal()}><PortalIcon name="Help" /></button>
    <dialog className="workspaceHelp" ref={help} aria-labelledby="workspace-help-heading">
      <h2 id="workspace-help-heading">Workspace help</h2>
      <p>Use the menu to open the pages available to your account. Search finds people, projects, tasks and announcements you can access.</p>
      <p>Open your avatar to view your profile or sign out. You can change your password in Settings.</p>
      <form method="dialog"><button className="primary" autoFocus>Close</button></form>
    </dialog>
  </>;
}
