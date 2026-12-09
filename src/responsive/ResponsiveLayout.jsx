import PortalIcon from "../components/PortalIcon";
import React from "react";

/**
 * Responsive navigation controls only.
 * Page navigation and business logic stay in main.jsx.
 */
export default function ResponsiveLayout({ mobile, mobileOpen, expanded, onToggle, onClose }) {
  const label = mobile ? (expanded ? "Close navigation" : "Open navigation")
    : (expanded ? "Collapse navigation" : "Expand navigation");
  return (
    <>
      <button
        type="button"
        className={`responsiveHamburger ${mobileOpen ? "open" : ""}`}
        onClick={onToggle}
        aria-label={label}
        aria-controls="portal-sidebar"
        aria-expanded={expanded}
        title={label}
      >
        {mobileOpen ? "×" : <PortalIcon name="Menu" />}
      </button>

      {mobileOpen && (
        <button
          type="button"
          className="responsiveSidebarOverlay"
          onPointerDown={onClose}
          onTouchStart={onClose}
          aria-label="Close navigation"
        />
      )}
    </>
  );
}
