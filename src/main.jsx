import { cachedRecord, invalidateWorkspace, workspacePaths } from "./workspaceCache";
import AttendanceExport from "./components/AttendanceExport";
import WorkspaceDashboard from "./components/WorkspaceDashboard";
import HeaderUtilities from "./components/HeaderUtilities";
import PortalIcon from "./components/PortalIcon";
import LoadingRows from "./components/LoadingRows";
import React, { useEffect, useRef, useState } from "react";
import { createRoot } from "react-dom/client";
import { api, getToken, setToken, clearToken } from "./api";
import "./styles.css";

import Login from "./components/Login";
import ForcePasswordChange from "./components/ForcePasswordChange";
import GlobalSearch from "./components/GlobalSearch";
import NotificationPanel from "./components/NotificationPanel";
import ActivityLogs from "./components/ActivityLogs";
import PortalFormModal from "./components/PortalFormModal";
import ProjectCreateModal from "./components/ProjectCreateModal";
import DashboardTasks from "./components/DashboardTasks";
import ProjectEditModal from "./components/ProjectEditModal";
import ProjectsTable from "./components/ProjectsTable";
import CompanyCalendar from "./components/CompanyCalendar";
import CreateUser from "./components/CreateUser";
import Chat from "./components/Chat";
import MessageMonitoring from "./components/MessageMonitoring";
import CodeManagement from "./components/CodeManagement";
import Profile from "./components/Profile";
import ManagementActionTable from "./components/ManagementActionTable";
import List from "./components/List";
import Card from "./components/Card";
import { normalizeRole, buildSidebarGroups, hasPermission, hasAnyPermission } from "./utils/navigation";
import triobyteLogo from "./Triobyte.jpeg";
import ResponsiveLayout from "./responsive/ResponsiveLayout";
import "./responsive/global.css";
import "./responsive/components/header.css";
import "./responsive/components/sidebar.css";
import "./responsive/pages/dashboard.css";
import "./responsive/pages/employees.css";
import "./responsive/pages/attendance.css";
import "./responsive/pages/management.css";
import "./responsive/pages/projects.css";
import "./responsive/pages/reports.css";
import "./responsive/pages/settings-profile.css";
import "./responsive/pages/login.css";
import "./responsive/pages/chat.css";
import "./responsive/pages/code-management.css";
import "./responsive/pages/message-monitoring.css";
import "./responsive/pages/calendar.css";
import "./responsive/pages/notifications.css";
import "./responsive/pages/profile.css";
import "./responsive/components/overlays.css";
import "./responsive/tables-compact.css";
import "./responsive/portal-density.css";
import "./portal-ui.css";

function EmployeeManagement({ rows, reload, internsOnly, currentRole, currentUserId, permissions }) {
  const [selectedUser, setSelectedUser] = useState(null);
  const [offboardingOpen, setOffboardingOpen] = useState(false);
  const [cancelTarget, setCancelTarget] = useState(null);
  const [form, setForm] = useState({
    last_working_day: new Date().toISOString().slice(0, 10),
    reason: "",
    retention_days: 30,
  });
  const [message, setMessage] = useState({ type: "", text: "" });
  const [busy, setBusy] = useState(false);
  const [createEmployeeOpen, setCreateEmployeeOpen] = useState(false);

  const role = normalizeRole(currentRole);
  const management = ["CEO", "ADMIN", "HR"].includes(role);
  const canCreateEmployee = hasPermission(permissions, "employees.create");

  function today() {
    return new Date().toISOString().slice(0, 10);
  }

  function openOffboarding(user) {
    setSelectedUser(user);
    setForm({
      last_working_day: today(),
      reason: "",
      retention_days: 30,
    });
    setMessage({ type: "", text: "" });
    setOffboardingOpen(true);
  }

  async function toggleBlock(user) {
    setMessage({ type: "", text: "" });
    try {
      const endpoint = user.blocked
        ? `/api/users/${user.id}/unblock`
        : `/api/users/${user.id}/block`;
      await api(endpoint, { method: "POST" });
      setMessage({
        type: "success",
        text: user.blocked ? "Account unblocked." : "Account blocked.",
      });
      reload();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Unable to update account.",
      });
    }
  }

  async function startOffboarding() {
    if (!selectedUser) return;

    const reason = form.reason.trim();
    if (!form.last_working_day) {
      setMessage({ type: "error", text: "Last working day is required." });
      return;
    }
    if (!reason) {
      setMessage({ type: "error", text: "Reason for leaving is required." });
      return;
    }
    if (![30, 60, 90].includes(Number(form.retention_days))) {
      setMessage({ type: "error", text: "Retention period must be 30, 60, or 90 days." });
      return;
    }

    setBusy(true);
    setMessage({ type: "", text: "" });

    try {
      await api(`/api/users/${selectedUser.id}/offboarding/start`, {
        method: "POST",
        body: {
          last_working_day: form.last_working_day,
          reason,
          retention_days: Number(form.retention_days),
        },
      });

      setOffboardingOpen(false);
      setSelectedUser(null);
      setMessage({
        type: "success",
        text: "Offboarding started. Portal access and company email login are now disabled.",
      });
      reload();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Unable to start offboarding.",
      });
    } finally {
      setBusy(false);
    }
  }

  async function cancelOffboarding() {
    if (!cancelTarget) return;

    setBusy(true);
    try {
      await api(`/api/users/${cancelTarget.id}/offboarding/cancel`, {
        method: "POST",
      });
      setCancelTarget(null);
      setMessage({
        type: "success",
        text: "Offboarding cancelled and the account was restored to Active.",
      });
      reload();
    } catch (err) {
      setMessage({
        type: "error",
        text: err.message || "Unable to cancel offboarding.",
      });
    } finally {
      setBusy(false);
    }
  }

  if (!management) {
    return (
      <div className="toolbar">
        <p>{internsOnly ? "Track intern details and restrictions." : "Manage company employees and create new accounts."}</p>
      </div>
    );
  }

  return (
    <>
      <div className="toolbar employeeToolbar">
        <p>{internsOnly ? "Track intern details and restrictions." : "Manage company employees and create new accounts."}</p>
        {!internsOnly && canCreateEmployee && (
          <button
            type="button"
            className="createEmployeeButton"
            onClick={() => setCreateEmployeeOpen(true)}
          >
            + Create Employee
          </button>
        )}
      </div>

      {message.text && (
        <div className={`formMessage ${message.type}`}>
          {message.text}
        </div>
      )}

      <List
        rows={rows}
        fields={[
          "employee_id",
          "full_name",
          "email",
          "role",
          "department",
          "designation",
          "employee_level",
          "blocked",
        ]}
        directoryTitle={internsOnly ? "Interns" : "Employees"}
        actorRole={role}
        actorId={currentUserId}
        onBlockToggle={toggleBlock}
        onOffboard={openOffboarding}
        onCancelOffboarding={setCancelTarget}
        onEmployeeUpdated={reload}
        permissions={permissions}
      />

      {createEmployeeOpen && !internsOnly && (
        <div
          className="portalModalBackdrop createEmployeeModalBackdrop"
          role="presentation"
          onMouseDown={(e) => {
            if (e.target === e.currentTarget) {
              setCreateEmployeeOpen(false);
            }
          }}
        >
          <div
            className="portalModal createEmployeeModal"
            role="dialog"
            aria-modal="true"
            aria-labelledby="create-employee-title"
          >
            <div className="portalModalHeader">
              <div>
                <div className="eyebrow">EMPLOYEE MANAGEMENT</div>
                <h2 id="create-employee-title">Create New Employee</h2>
              </div>
              <button
                type="button"
                className="modalClose"
                onClick={() => setCreateEmployeeOpen(false)}
                aria-label="Close"
              >
                Ã—
              </button>
            </div>
            <div className="portalModalBody createEmployeeModalBody">
              <CreateUser currentRole={currentRole} onCreated={reload} />
            </div>
          </div>
        </div>
      )}

      {offboardingOpen && selectedUser && (
        <div
          className="portalModalBackdrop"
          onClick={() => !busy && setOffboardingOpen(false)}
        >
          <div
            className="portalModal"
            onClick={(e) => e.stopPropagation()}
            style={{ width: "min(560px, calc(100vw - 32px))", maxWidth: 560 }}
          >
            <div style={{ padding: "22px 24px 18px", borderBottom: "1px solid var(--border)" }}>
              <div style={{ fontSize: 11, fontWeight: 800, letterSpacing: ".16em", color: "var(--accent)", marginBottom: 7 }}>
                START OFFBOARDING
              </div>
              <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "center" }}>
                <h2 style={{ margin: 0, color: "var(--text)" }}>{selectedUser.full_name}</h2>
                <button
                  type="button"
                  className="modalClose"
                  onClick={() => !busy && setOffboardingOpen(false)}
                  aria-label="Close"
                >
                  Ã—
                </button>
              </div>
            </div>

            <div style={{ padding: 24 }}>
              <div
                style={{
                  background: "#5a3f13",
                  color: "#f8dda0",
                  border: "1px solid #c58a19",
                  borderRadius: 12,
                  padding: "14px 16px",
                  fontWeight: 600,
                  lineHeight: 1.45,
                  marginBottom: 22,
                }}
              >
                This will immediately block portal login and mark the company email login as disabled. It does not delete the mailbox.
              </div>

              <div className="detailGrid" style={{ margin: "0 0 20px" }}>
                {[
                  ["Full Name", selectedUser.full_name],
                  ["Employee ID", selectedUser.employee_id],
                  ["Role", selectedUser.role],
                  ["Department", selectedUser.department],
                  ["Company Email", selectedUser.email],
                ].map(([label, value]) => (
                  <div className="detail" key={label}>
                    <small>{label}</small>
                    <b>{value || "â€“"}</b>
                  </div>
                ))}
              </div>

              <label className="modalField">
                <span>Last Working Day *</span>
                <input
                  type="date"
                  min={today()}
                  value={form.last_working_day}
                  onChange={(e) => setForm((v) => ({ ...v, last_working_day: e.target.value }))}
                />
              </label>

              <label className="modalField">
                <span>Reason for Leaving *</span>
                <textarea
                  value={form.reason}
                  onChange={(e) => setForm((v) => ({ ...v, reason: e.target.value }))}
                  placeholder="Enter the reason for leaving"
                />
              </label>

              <label className="modalField">
                <span>Data Retention Period *</span>
                <select
                  value={form.retention_days}
                  onChange={(e) => setForm((v) => ({ ...v, retention_days: Number(e.target.value) }))}
                >
                  <option value={30}>30 days</option>
                  <option value={60}>60 days</option>
                  <option value={90}>90 days</option>
                </select>
              </label>

              <div className="warning" style={{ marginTop: 18 }}>
                System access will be disabled immediately. The company email will be deactivated, incoming mail will be forwarded to the fixed company address, and an automatic reply will be sent. Company work and audit history are preserved permanently for CEO, Admin and HR.
              </div>
            </div>

            <div className="modalActions">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => setOffboardingOpen(false)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={startOffboarding}
              >
                {busy ? "Starting..." : "Start Offboarding"}
              </button>
            </div>
          </div>
        </div>
      )}

      {cancelTarget && (
        <div
          className="portalModalBackdrop"
          onClick={() => !busy && setCancelTarget(null)}
        >
          <div className="portalModal" onClick={(e) => e.stopPropagation()}>
            <h3>Cancel Offboarding?</h3>
            <p>
              This requires confirmation. Cancelling will restore <b>{cancelTarget.full_name}</b> to Active and reactivate portal/email access.
            </p>
            <div className="modalActions">
              <button
                type="button"
                className="secondary"
                disabled={busy}
                onClick={() => setCancelTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="primary"
                disabled={busy}
                onClick={cancelOffboarding}
              >
                {busy ? "Saving..." : "Confirm Cancellation"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
const headerSectionMap = {
  Dashboard: "Workspace",
  Projects: "Workspace",
  Tasks: "Workspace",
  Chat: "Workspace",
  Calendar: "Workspace",
  Employees: "People",
  "Intern Management": "People",
  Attendance: "People",
  "Leave Management": "People",
  "Daily Work": "People",
  "Code Management": "Tools",
  "Message Monitoring": "Tools",
  Announcements: "Tools",
  Organization: "People",
  Profile: "Account",
  Settings: "Account",
};

const headerPageMap = {
  Employees: "Employee",
  "Intern Management": "Intern Management",
};

function App() {
  const [me, setMe] = useState(null);
  const [restoring, setRestoring] = useState(() => Boolean(getToken()));
  const [sessionError, setSessionError] = useState("");
  const [page, setPage] = useState("Dashboard");
  const [theme, setTheme] = useState(
    localStorage.getItem("tb_theme") || "light"
  );
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [notificationOpen, setNotificationOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [profileMenuOpen, setProfileMenuOpen] = useState(false);
  const profileMenuRef = useRef(null);
  const [reloadKey, setReloadKey] = useState(0);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const [mobileViewport, setMobileViewport] = useState(() => typeof window !== "undefined" && window.innerWidth <= 900);
  const [openSidebarGroups, setOpenSidebarGroups] = useState({});

  useEffect(() => {
    const handleViewportChange = () => {
      const isMobile = window.innerWidth <= 900;
      setMobileViewport(isMobile);
      if (!isMobile) setMobileSidebarOpen(false);
    };

    handleViewportChange();
    window.addEventListener("resize", handleViewportChange);
    return () => window.removeEventListener("resize", handleViewportChange);
  }, []);

  useEffect(() => {
    document.body.style.overflow = mobileViewport && mobileSidebarOpen ? "hidden" : "";
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileViewport, mobileSidebarOpen]);

  function toggleResponsiveNavigation() {
    if (mobileViewport) {
      setMobileSidebarOpen((open) => !open);
      return;
    }
    setSidebarCollapsed((value) => !value);
  }

  function closeResponsiveNavigation() {
    if (mobileViewport) setMobileSidebarOpen(false);
  }
  const [permissions, setPermissions] = useState(null);

  function applySavedProfile(user) {
    setMe(current => current && String(current.id) === String(user.id) ? { ...current, ...user } : current);
  }

  useEffect(() => {
    if (!me?.id) return;
    let latest = 0;
    function syncIdentity() {
      if (document.hidden) return;
      const request = ++latest;
      api("/api/me").then(user => {
        if (request !== latest || String(user.id) !== String(me.id)) return;
        setMe(current => current && Object.keys(user).some(key => user[key] !== current[key]) ? user : current);
      }).catch(() => {});
    }
    window.addEventListener("focus", syncIdentity);
    document.addEventListener("visibilitychange", syncIdentity);
    window.addEventListener("tb-profile-changed", syncIdentity);
    return () => {
      latest++;
      window.removeEventListener("focus", syncIdentity);
      document.removeEventListener("visibilitychange", syncIdentity);
      window.removeEventListener("tb-profile-changed", syncIdentity);
    };
  }, [me]);

  async function loadMe() {
    const token = getToken();
    setSessionError("");
    try {
      const result = await api("/api/me");

      if (token !== getToken()) return;
      setMe(result);
      try {
        const permissionResult = await api("/api/me/permissions");
        setPermissions(permissionResult.permissions || permissionResult || []);
      } catch (_) {
        setPermissions(null);
      }
      return result;
    } catch (err) {
      if (getToken() !== token) return;
      if (err.status === 401 || err.status === 403) {
        clearToken();
        setMe(null);
        throw err;
      }
      setSessionError(err.message);
      return null;
    }
  }

  useEffect(() => {
    if (getToken()) {
      loadMe().catch(() => {}).finally(() => setRestoring(false));
    }
  }, []);

  useEffect(() => {
    function closeProfileMenu(event) {
      if (profileMenuRef.current && !profileMenuRef.current.contains(event.target)) {
        setProfileMenuOpen(false);
      }
    }

    if (profileMenuOpen) {
      document.addEventListener("mousedown", closeProfileMenu);
    }

    return () => document.removeEventListener("mousedown", closeProfileMenu);
  }, [profileMenuOpen]);

  useEffect(() => {
    if (!me) return;
    let active = true;
    const loadUnread = () => {
      api("/api/notifications")
        .then((result) => {
          if (active) setUnreadCount(Number(result.unread || 0));
        })
        .catch(() => {});
    };
    loadUnread();
    const timer = setInterval(loadUnread, 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [me]);

  useEffect(() => {
    if (!me) return;

    const runAutoLogout = async () => {
      try { await api("/api/logout", { method: "POST" }); } catch (_) {}
      clearToken();
      setMe(null);
      window.location.reload();
    };

    const now = new Date();
    const target = new Date(now);
    target.setHours(23, 0, 0, 0);
    if (target <= now) target.setDate(target.getDate() + 1);

    const timeout = setTimeout(runAutoLogout, target.getTime() - now.getTime());
    return () => clearTimeout(timeout);
  }, [me]);

  // IMPORTANT:
  // Use braces so this effect returns nothing.
  useEffect(() => {
    document.body.dataset.theme = theme;
  }, [theme]);

  const refreshCurrentPage = () => {
    if (workspacePaths[page]) invalidateWorkspace("/api/" + workspacePaths[page]);
    setReloadKey((key) => key + 1);
  };

  useEffect(() => {
    if (!me) return;

    const path = workspacePaths[page];

    if (!path) { setLoading(false); return; }

    let active = true;

    const endpoint = "/api/" + path;
    const cached = cachedRecord(endpoint, getToken());
    function show(value) {
      if (active) setData(previous => previous[page] === value ? previous : { [page]: value });
    }
    if (cached !== undefined) show(cached);
    setLoading(cached === undefined);
    function update() {
      if (document.hidden) return;
      api(endpoint).then(show).catch(error => {
        if (error.status === 403) { show([]); return; }
        if (active && cached === undefined) setData(previous => previous[page] === undefined ? { [page]: [] } : previous);
      }).finally(() => { if (active) setLoading(false); });
    }
    update();
    const timer = window.setInterval(update, 60000);
    window.addEventListener("focus", update);
    document.addEventListener("visibilitychange", update);
    return () => {
      active = false;
      clearInterval(timer);
      window.removeEventListener("focus", update);
      document.removeEventListener("visibilitychange", update);
    };
  }, [page, me, reloadKey]);



  useEffect(() => {
    if (!me || !permissions || me.must_change_password) return;
    let cancelled = false;
    const paths = new Set(buildSidebarGroups(me.role, permissions)
      .flatMap(group => group.items).map(name => workspacePaths[name]).filter(Boolean));
    async function warmWorkspace() {
      for (const path of paths) {
        if (cancelled || !getToken()) break;
        await api("/api/" + path).catch(() => {});
      }
    }
    warmWorkspace();
    return () => { cancelled = true; };
  }, [me, permissions]);

  useEffect(() => {
    const endSession = () => window.location.reload();
    function handleStorage(event) {
      if (event.key === "tb_token" || event.key === null) endSession();
      if (event.key === "tb_workspace_change" && event.newValue) {
        try {
          const { path } = JSON.parse(event.newValue);
          invalidateWorkspace(path);
          if (path === "/api/profile") window.dispatchEvent(new Event("tb-profile-changed"));
          setReloadKey(key => key + 1);
        } catch { /* Ignore invalid notifications from older tabs. */ }
      }
    }
    window.addEventListener("storage", handleStorage);
    window.addEventListener("tb-session-ended", endSession);
    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("tb-session-ended", endSession);
    };
  }, []);

  if (restoring) return <LoadingRows label="Opening workspace" />;
  if (sessionError && getToken()) return <div className="login"><section className="loginCard" role="alert">
    <h1>Workspace unavailable</h1><p>{sessionError}</p>
    <button className="primary" onClick={() => { setRestoring(true); loadMe().catch(() => {}).finally(() => setRestoring(false)); }}>Retry connection</button>
  </section></div>;
  if (!getToken() || !me) {
    return <Login onLogin={loadMe} />;
  }

  const role =
  normalizeRole(me.role);

const requiresPasswordChange =
  me.must_change_password === true;

if (requiresPasswordChange) {
  return (
    <ForcePasswordChange
      me={me}
      onPasswordChanged={loadMe}
    />
  );
}

  async function logout() {
    try {
      await api("/api/logout", { method: "POST" });
    } catch (_) {
      // The local logout must still complete even if the server is unavailable.
    }
    clearToken();
    setMe(null);
    window.location.reload();
  }

  const sidebarMenuGroups = buildSidebarGroups(me.role, permissions);
  const compactRail = !mobileViewport && sidebarCollapsed;
  const activeGroupId = sidebarMenuGroups.find((group) =>
    group.items.some((name) => name === page)
  )?.id;

  return (
    <div className={`app ${compactRail ? "sidebarCollapsed" : ""} ${mobileViewport ? "mobileViewport" : ""} ${mobileSidebarOpen ? "mobileSidebarOpen" : ""}`}>
      <aside id="portal-sidebar" aria-label="Workspace sidebar">
        <div className="brand">
          <img src={triobyteLogo} className="brandImage" alt="TrioByte" />
          <div className="brandText">
            <div className="brandName">TRIOBYTE</div>
            <div className="brandTagline">TECHNOLOGY</div>
          </div>
        </div>

        <nav className="sidebarNav" aria-label="Main navigation">
          {sidebarMenuGroups.map((group) => {

            const isActiveGroup = group.id === activeGroupId;
            const isOpen = compactRail || (openSidebarGroups[group.id] ?? isActiveGroup);
            const submenuId = "nav-group-" + group.id;

            return (
              <div
                className={`navGroup ${isOpen ? "open" : ""} ${isActiveGroup ? "containsActive" : ""}`}
                key={group.id}
              >
                <button
                  type="button"
                  className="navGroupTrigger"
                  onClick={() =>
                    setOpenSidebarGroups((current) => ({
                      ...current,
                      [group.id]: !(current[group.id] ?? isActiveGroup),
                    }))
                  }
                  aria-controls={submenuId}
                  aria-expanded={isOpen}
                >
                  <span className="navGroupTitle">
                    
                    <span>{group.label}</span>
                  </span>
                  <span aria-hidden="true">{isOpen ? "−" : "+"}</span>
                </button>

                <div className="navSubmenu" id={submenuId} hidden={!isOpen}>
                  <div className="navSubmenuInner">
                    {group.items.map((name) => {

                      return (
                        <button
                          key={name}
                          aria-label={name}
                          title={name}
                          aria-current={page === name ? "page" : undefined}
                          className={`navSubmenuItem ${page === name ? "active" : ""}`}
                          onClick={() => {
                            setPage(name);
                            closeResponsiveNavigation();
                          }}
                        >
                          <PortalIcon name={name} />
                          <span className="navLabel">{name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            );
          })}
        </nav>

        <div className="user">
          <div className="avatar">
            {me.photo_url ? <img className="topAvatarImage" src={me.photo_url} alt="Profile" /> : (me.full_name?.[0] || "U")}
          </div>

          <div>
            <b>{me.full_name}</b>

            <small>
              {me.designation || me.role}
            </small>
          </div>

          <button
            className="logout"
            onClick={logout}
          >
            Sign out
          </button>
        </div>
      </aside>

      <ResponsiveLayout
        expanded={mobileViewport ? mobileSidebarOpen : !sidebarCollapsed}
        mobileOpen={mobileViewport && mobileSidebarOpen}
        mobile={mobileViewport}
        onToggle={toggleResponsiveNavigation}
        onClose={closeResponsiveNavigation}
      />

      <main>
        <header>
          <span className="pageBreadcrumb">
            <span className="workspaceLabel">{headerSectionMap[page] || "Workspace"}</span>
            <span className="headerSlash">/</span>
            <strong>{headerPageMap[page] || page}</strong>
          </span>

          <div className="headerActions">
            <HeaderUtilities />

            <button
              type="button"
              className="headerIconButton"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              title="Search"
            >
              <PortalIcon name="Search" /><span className="headerSearchLabel">Search</span>
            </button>

            <button
              type="button"
              className="headerIconButton notificationBell"
              onClick={() => setNotificationOpen(true)}
              aria-label={unreadCount ? `Notifications, ${unreadCount} unread` : "Notifications"}
              title="Notifications"
            >
              <PortalIcon name="Notifications" />
              {unreadCount > 0 && <span className="notificationBadge">{unreadCount > 9 ? "9+" : unreadCount}</span>}
            </button>

            <div className="profileMenuWrap" ref={profileMenuRef}>
              <button
                type="button"
                className="topAvatar profileMenuTrigger"
                onClick={() => setProfileMenuOpen((open) => !open)}
                aria-label="Open profile menu"
                aria-expanded={profileMenuOpen}
                title="Account"
              >
                {me.photo_url ? <img className="topAvatarImage" src={me.photo_url} alt="Profile" /> : (me.full_name?.[0] || "U")}
              </button>

              {profileMenuOpen && (
                <div className="profileDropdown">
                  <div className="profileDropdownUser">
                    <div className="profileDropdownAvatar">
                      {me.photo_url ? <img className="topAvatarImage" src={me.photo_url} alt="Profile" /> : (me.full_name?.[0] || "U")}
                    </div>
                    <div>
                      <b>{me.full_name}</b>
                      <small>{me.designation || me.role}</small>
                    </div>
                  </div>

                  <div className="profileDropdownDivider" />

                  <button
                    type="button"
                    onClick={() => {
                      setPage("Profile");
                      setProfileMenuOpen(false);
                    }}
                  >
                    
                    Profile
                  </button>

                  <button type="button" role="switch" aria-checked={theme === "dark"}
                    className="profileThemeSwitch" onClick={() => {
                      const next = theme === "dark" ? "light" : "dark";
                      setTheme(next);
                      localStorage.setItem("tb_theme", next);
                    }}>
                    Dark mode <span className="themeTrack" aria-hidden="true" />
                  </button>

                  <button
                    type="button"
                    className="profileDropdownLogout"
                    onClick={logout}
                  >
                    
                    Log out
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        <GlobalSearch
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          onSelect={(result) => {
            setPage(result.page);
            setSearchOpen(false);
          }}
        />

        <NotificationPanel
  canReviewResets={["CEO","ADMIN","HR"].includes(role)}
  open={notificationOpen}
  onClose={() => setNotificationOpen(false)}
  onUnreadChange={setUnreadCount}
  onNavigate={(targetPage) => {
    setPage(targetPage);
    setNotificationOpen(false);
  }}
/>

        <section className={`content ${["Chat", "Message Monitoring"].includes(page) ? "contentSpecial" : ""}`}>
          <div className="eyebrow">
            {headerSectionMap[page] || "Workspace"}
          </div>

          <h1>{page}</h1>

          {me.must_change_password && (
            <div className="warning">
              You must change the default password before using the portal.
            </div>
          )}

          <Page
            pages={sidebarMenuGroups.flatMap(group => group.items)}
            navigate={setPage}
            page={page}
            me={me}
            data={data[page]}
            loading={loading}
            theme={theme}
            setTheme={setTheme}
            onProfileSaved={applySavedProfile}
            refresh={loadMe}
            refreshPage={refreshCurrentPage}
            permissions={permissions}
          />
        </section>
      </main>
    </div>
  );
}


function Page({
  pages,
  navigate,
  page,
  me,
  data,
  loading,
  theme,
  setTheme,
  refresh,
  onProfileSaved,
  refreshPage,
  permissions,
}) {
  // ALL HOOKS MUST BE HERE.
  // Never put useState inside an if statement.

  const [oldPassword, setOldPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [notice, setNotice] = useState({ type: "", message: "" });
  const [securityOpen, setSecurityOpen] = useState(false);
  const [confirmPassword, setConfirmPassword] = useState("");
  const [modal, setModal] = useState(null);
  const [modalValues, setModalValues] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [editingProject, setEditingProject] = useState(null);
  const [movingProjectId, setMovingProjectId] = useState(null);

  useEffect(() => {
    if (notice.type !== "success" || !notice.message) return;
    const timer = window.setTimeout(() => {
      setNotice({ type: "", message: "" });
    }, 4000);
    return () => window.clearTimeout(timer);
  }, [notice.type, notice.message]);

  function openModal(type, values = {}) { setModal(type); setModalValues(values); setNotice({ type: "", message: "" }); }
  function closeModal() { if (!submitting) { setModal(null); setModalValues({}); } }

  async function moveProjectToNextPhase(project) {
    try {
      setMovingProjectId(project.id);
      setNotice({ type: "", message: "" });
      const result = await api(`/api/projects/${project.id}/next-phase`, { method: "POST" });
      setNotice({ type: "success", message: result.message || "Project moved to the next phase." });
      refreshPage();
    } catch (err) {
      setNotice({ type: "error", message: err.message || "Unable to move project to the next phase." });
    } finally {
      setMovingProjectId(null);
    }
  }

  async function updateRecordStatus(type, id, status) {
    try {
      setNotice({ type: "", message: "" });
      const isSalary = type === "salary";
      const endpoint = isSalary ? `/api/salary/${id}/approval` : `/api/leave/${id}`;
      const body = isSalary
        ? { action: status }
        : { status };
      const result = await api(endpoint, { method: "PUT", body });
      setNotice({
        type: "success",
        message: result.message || "Updated successfully.",
      });
      refreshPage();
    } catch (err) {
      setNotice({ type: "error", message: err.message || "Unable to update the record." });
    }
  }

  async function submit(path, body) {
    try {
      setSubmitting(true);
      setNotice({ type: "", message: "" });
      await api(path, { method: "POST", body });
      setNotice({ type: "success", message: "Saved successfully." });
      setModal(null);
      setModalValues({});
      if (["Projects", "Leave Management", "Salary"].includes(page)) {
        window.setTimeout(() => refreshPage(), 300);
      }
    } catch (err) {
      setNotice({ type: "error", message: err.message || "Unable to save. Please try again." });
    } finally {
      setSubmitting(false);
    }
  }

  if (loading && !["Chat", "Message Monitoring", "Profile", "Settings", "Calendar", "Code Management"].includes(page)) return <LoadingRows label={"Loading " + page} />;

  if (page === "Dashboard") {
    return <WorkspaceDashboard dashboard={data} me={me} pages={pages} navigate={navigate} />;
  }

  if (page === "Tasks") {
    const dashboard = data || {};
    return (
      <DashboardTasks
        dashboard={dashboard}
        me={me}
        onRefresh={refreshPage}
        permissions={permissions}
      />
    );
  }

  if (page === "Profile") {
    return <Profile me={me} onSaved={onProfileSaved} />;
  }

  if (page === "Settings") {
    async function updatePassword() {
      if (!oldPassword.trim()) {
        setNotice({ type: "error", message: "Please enter your current password." });
        return;
      }

      if (newPassword.length < 6) {
        setNotice({ type: "error", message: "New password must be at least 6 characters." });
        return;
      }

      if (newPassword !== confirmPassword) {
        setNotice({ type: "error", message: "New password and confirmation do not match." });
        return;
      }

      try {
        const changed = await api("/api/settings/password", {
          method: "PUT",
          body: {
            currentPassword: oldPassword,
            newPassword,
          },
        });

        if (changed.token) setToken(changed.token);
        setNotice({ type: "success", message: "Password updated successfully." });
        setOldPassword("");
        setNewPassword("");
        setConfirmPassword("");
        setSecurityOpen(false);

        await refresh();
      } catch (err) {
        setNotice({ type: "error", message: err.message || "Unable to update password." });
      }
    }

    return (
      <>
        {notice.message && (
          <div className={`formMessage ${notice.type}`}>{notice.message}</div>
        )}

        <div className="settingsPage">
          <div className="settingsIntro">
            <p>Manage your portal preferences and account security.</p>
          </div>

          <section className="settingsSection">
            <div className="settingsSectionHeader">
              <div>
                
                <div>
                  <h2>Appearance</h2>
                  <p>Choose how the portal looks for you.</p>
                </div>
              </div>
            </div>

            <div className="appearanceOptions">
              {[
                ["light", "Light", "Bright and clean"],
                ["dark", "Dark", "Easy on the eyes"],
                ["accent", "Accent", "Use the accent theme"],
              ].map(([currentTheme, title, description]) => (
                <button
                  key={currentTheme}
                  className={`appearanceOption ${theme === currentTheme ? "selected" : ""}`}
                  onClick={() => {
                    setTheme(currentTheme);
                    localStorage.setItem("tb_theme", currentTheme);
                  }}
                >
                  
                  <span>
                    <strong>{title}</strong>
                    <small>{description}</small>
                  </span>
                  {theme === currentTheme && <small>Selected</small>}
                </button>
              ))}
            </div>
          </section>

          <section className="settingsSection securitySection">
            <button
              type="button"
              className={`securityTrigger ${securityOpen ? "open" : ""}`}
              onClick={() => {
                setSecurityOpen((value) => !value);
                setNotice({ type: "", message: "" });
              }}
            >
              <span className="securityTriggerLeft">
                
                <span>
                  <strong>Security</strong>
                  <small>Change your company portal password</small>
                </span>
              </span>
              <span className="securityTriggerRight">
                <span>{securityOpen ? "Close" : "Change password"}</span>
                <span className="chevron">{securityOpen ? "âŒƒ" : "â€º"}</span>
              </span>
            </button>

            {securityOpen && (
              <div className="securityPanel">
                <div className="securityPanelIntro">
                  
                  <div>
                    <h3>Update your password</h3>
                    <p>Enter your current password, then choose a new password for your account.</p>
                  </div>
                </div>

                <div className="passwordFields">
                  <label>
                    Current password
                    <input
                      type="password"
                      placeholder="Enter current password"
                      value={oldPassword}
                      onChange={(e) => setOldPassword(e.target.value)}
                      autoComplete="current-password"
                    />
                  </label>

                  <label>
                    New password
                    <input
                      type="password"
                      placeholder="At least 6 characters"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </label>

                  <label>
                    Confirm new password
                    <input
                      type="password"
                      placeholder="Re-enter your new password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      autoComplete="new-password"
                    />
                  </label>
                </div>

                <div className="securityActions">
                  <button
                    type="button"
                    className="secondaryButton"
                    onClick={() => {
                      setOldPassword("");
                      setNewPassword("");
                      setConfirmPassword("");
                      setNotice({ type: "", message: "" });
                      setSecurityOpen(false);
                    }}
                  >
                    Cancel
                  </button>
                  <button type="button" className="primary" onClick={updatePassword}>
                    Update Password
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>
      </>
    );
  }

  if (page === "Calendar") {
    return <CompanyCalendar me={me} />;
  }

  if (page === "Organization") {
    const employees = Array.isArray(data) ? data : [];
    const activeEmployees = employees.filter((employee) => !employee.blocked);
    const inactiveEmployees = employees.filter((employee) => employee.blocked);

    return (
      <>
        <div className="grid stats">
          <Card n={employees.length} t="Total Employees" />
          <Card n={activeEmployees.length} t="Active Employees" />
          <Card n={inactiveEmployees.length} t="Inactive Employees" />
        </div>

        <h2>Employee Status</h2>

        {employees.length === 0 ? (
          <div className="card">
            <p>No employees found.</p>
          </div>
        ) : (
          <div className="card" style={{ overflowX: "auto" }}>
            <table className="organizationTable" style={{ width: "100%", borderCollapse: "collapse" }}>
              <thead>
                <tr>
                  {["Employee", "Employee ID", "Department", "Designation", "Status"].map((heading) => (
                    <th
                      key={heading}
                      style={{
                        textAlign: "left",
                        padding: "12px 14px",
                        borderBottom: "1px solid var(--border)",
                        fontSize: 12,
                        letterSpacing: ".05em",
                      }}
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {employees.map((employee) => {
                  const active = !employee.blocked;

                  return (
                    <tr key={employee.id || employee.employee_id}>
                      <td style={{ padding: "14px", borderBottom: "1px solid var(--border-soft)", fontWeight: 700 }}>
                        {employee.full_name || "â€“"}
                      </td>
                      <td style={{ padding: "14px", borderBottom: "1px solid var(--border-soft)" }}>
                        {employee.employee_id || "â€“"}
                      </td>
                      <td style={{ padding: "14px", borderBottom: "1px solid var(--border-soft)" }}>
                        {employee.department || "â€“"}
                      </td>
                      <td style={{ padding: "14px", borderBottom: "1px solid var(--border-soft)" }}>
                        {employee.designation || employee.role || "â€“"}
                      </td>
                      <td style={{ padding: "14px", borderBottom: "1px solid var(--border-soft)" }}>
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: 7,
                            fontWeight: 700,
                            color: active ? "var(--good-text)" : "var(--bad-text)",
                          }}
                        >
                          <span
                            style={{
                              width: 8,
                              height: 8,
                              borderRadius: "50%",
                              background: active ? "#22a06b" : "#d64545",
                            }}
                          />
                          {active ? "Active" : "Inactive"}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </>
    );
  }

  if (
    page === "Employees" ||
    page === "Intern Management"
  ) {
    const rows = (data || []).filter((user) => {
      if (page === "Intern Management") {
        return normalizeRole(user.role) === "INTERN";
      }
      return true;
    });

    const role = normalizeRole(me.role);

    return (
      <EmployeeManagement
        rows={rows}
        currentRole={role}
        currentUserId={me.id}
        permissions={permissions}
        reload={refreshPage}
        internsOnly={page === "Intern Management"}
      />
    );
  }

  if (page === "Chat") {
    return <Chat me={me} permissions={permissions} />;
  }

  if (page === "Message Monitoring") {
    return <MessageMonitoring me={me} permissions={permissions} />;
  }

  if (page === "Code Management") {
    return <CodeManagement me={me} permissions={permissions} />;
  }

  if (
    [
      "Projects",
      "Attendance",
      "Leave Management",
      "Daily Work",
      // "Salary",
      // "Overtime",
      "Announcements",
      "Code Management",
      "Chat",
    ].includes(page)
  ) {
    const rows = Array.isArray(data) ? data : [];

    const hidden = [
      "id",
      "password_hash",
      "user_id",
      "project_id",
      "assigned_to",
      "assignee_id",
      "created_by",
      "reviewed_by",
      "owner_id",
      "receiver_id",
      "sender_id",
      "lead_id",
      "created_by_name",
    ];

    const fields =
      page === "Projects"
        ? [
            "name",
            "description",
            "lead_name",
            "member_count",
            "start_date",
            "deadline",
            "status",
            "priority",
            "progress",
          ].filter((field) =>
            rows.some((row) =>
              Object.prototype.hasOwnProperty.call(row, field)
            )
          )
        : rows[0]
          ? Object.keys(rows[0])
              .filter((key) => !hidden.includes(key))
              .slice(0, 7)
          : [];

    const role = normalizeRole(me.role);

    return (
      <>
        <div className="moduleTop">
          <p>
            {loading
              ? "Loading..."
              : `${rows.length} record(s)`}
          </p>

          {page === "Attendance" && hasAnyPermission(permissions, ["attendance.view_all", "attendance.view_own"]) && (
            <AttendanceExport me={me} permissions={permissions} canSelect={hasPermission(permissions, "attendance.view_all")} />
          )}
          {page === "Projects" && hasPermission(permissions, "projects.create") && (
  <button
    className="primary"
    onClick={() => openModal("project")}
  >
    + Create Project
  </button>
)}

{page === "Leave Management" && (
  <button
    className="primary"
    onClick={() =>
      openModal("leave", {
        from_date: "",
        to_date: "",
        reason: "",
      })
    }
  >
    Request Leave
  </button>
)}

          
          {page === "Daily Work" && <button className="primary" onClick={() => openModal("work", { content: "", progress: "50" })}>Add Work Log</button>}
          {page === "Announcements" && hasPermission(permissions, "announcements.create") && <button className="primary" onClick={() => openModal("announcement", { title: "", content: "" })}>New Announcement</button>}
        </div>

        {notice.message && <div className={`formMessage ${notice.type}`}>{notice.message}</div>}

        {modal === "project" && <ProjectCreateModal onClose={closeModal} onCreated={() => { closeModal(); refreshPage(); }} />}
        {editingProject && <ProjectEditModal project={editingProject} me={me} permissions={permissions} onClose={() => setEditingProject(null)} onSaved={() => { setEditingProject(null); refreshPage(); }} />}


        {modal === "leave" && <PortalFormModal title="Request Leave" fields={[{ name: "from_date", label: "From date", type: "date" }, { name: "to_date", label: "To date", type: "date" }, { name: "reason", label: "Reason", type: "textarea", placeholder: "Enter the reason for leave" }]} values={modalValues} setValues={setModalValues} onClose={closeModal} submitting={submitting} onSubmit={() => { if (!modalValues.from_date || !modalValues.to_date) { setNotice({ type: "error", message: "Please select both leave dates." }); return; } submit("/api/leave", { from_date: modalValues.from_date, to_date: modalValues.to_date, reason: modalValues.reason || "" }); }} />}

        {modal === "work" && <PortalFormModal title="Add Work Log" fields={[{ name: "content", label: "Work completed", type: "textarea", placeholder: "Describe what you worked on" }, { name: "progress", label: "Progress (%)", type: "number" }]} values={modalValues} setValues={setModalValues} onClose={closeModal} submitting={submitting} onSubmit={() => { if (!modalValues.content?.trim()) { setNotice({ type: "error", message: "Please enter your work details." }); return; } submit("/api/daily-work", { content: modalValues.content.trim(), progress: Number(modalValues.progress || 0) }); }} />}

        {modal === "announcement" && <PortalFormModal title="New Announcement" fields={[{ name: "title", label: "Title", type: "text", placeholder: "Announcement title" }, { name: "content", label: "Message", type: "textarea", placeholder: "Write the announcement" }]} values={modalValues} setValues={setModalValues} onClose={closeModal} submitting={submitting} onSubmit={() => { if (!modalValues.title?.trim()) { setNotice({ type: "error", message: "Announcement title is required." }); return; } submit("/api/announcements", { title: modalValues.title.trim(), content: modalValues.content || "" }); }} />}

        {page === "Projects" ? (
          <ProjectsTable
            rows={rows}
            me={me}
            onEdit={setEditingProject}
            onNextPhase={moveProjectToNextPhase}
            movingId={movingProjectId}
            permissions={permissions}
          />
        ) : page === "Leave Management" ? (
          <ManagementActionTable
            rows={rows}
            fields={fields}
            type="leave"
            canManage={hasAnyPermission(permissions, ["leave.approve", "leave.reject"])}
            onStatusChange={updateRecordStatus}
            role={role}
            permissions={permissions}
          />
        ) : page === "Salary" ? (
          <ManagementActionTable
            rows={rows}
            fields={fields}
            type="salary"
            canManage={hasAnyPermission(permissions, ["salary.review", "salary.approve", "salary.process"])}
            onStatusChange={updateRecordStatus}
            role={role}
            permissions={permissions}
          />
        ) : (
          <List rows={rows} fields={fields} />
        )}

        {page === "Attendance" && hasPermission(permissions, "attendance.manage") && (
          <ActivityLogs />
        )}
      </>
    );
  }

  return (
    <div className="card">
      <h2>{page}</h2>

      <p>
        This page is unavailable.
      </p>
    </div>
  );
}

createRoot(
  document.getElementById("root")
).render(<App />);