import { useRef } from "react";
import ProjectsTable from "./ProjectsTable";

const sampleProjects = [
  { id: 1, name: "Office move", description: "Prepare the new office", lead_name: "Avery", member_count: 4, start_date: "2026-11-02", deadline: "2026-12-18", status: "In progress", priority: "High", progress: 65 },
  { id: 2, name: "Handbook", description: "Update onboarding guides", lead_name: "Riley", member_count: 2, start_date: "2026-11-10", deadline: "2026-12-04", status: "Completed", priority: "Medium", progress: 100 }
];

export default function ProjectDemo() {
  const dialog = useRef(null);
  return (
    <>
      <button className="demoLauncher" type="button" onClick={() => dialog.current.showModal()}>Explore project demo</button>
      <dialog className="projectDemo" ref={dialog} aria-labelledby="demo-title">
        <div className="demoHeading">
          <h2 id="demo-title">Projects</h2>
          <button type="button" autoFocus onClick={() => dialog.current.close()}>Close</button>
        </div>
        <p>Demo workspace with sample records.</p>
        <ProjectsTable rows={sampleProjects} />
      </dialog>
    </>
  );
}
