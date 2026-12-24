import { useEffect, useState } from "react";
import { api } from "../api";

export default function ResetRequests({ requestId, onBack, onHandled }) {
  const [rows, setRows] = useState(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let active = true;
    api("/auth/password-reset-requests").then(list => {
      if (active) setRows(list.filter(row => requestId ? String(row.id) === String(requestId) : row.status === "PENDING"));
    }).catch(err => { if (active) setError(err.message); });
    return () => { active = false; };
  }, [requestId, attempt]);

  async function approve(row) {
    setBusy(true);
    setError("");
    try {
      const result = await api(`/auth/password-reset-requests/${row.id}/handle`, { method: "PUT" });
      setReceipt({ ...result, email:row.email });
      onHandled();
    } catch (err) {
      setError(err.message);
      setAttempt(value => value + 1);
    } finally { setBusy(false); }
  }
  return <section className="resetReview" aria-label="Password reset requests">
    <h3>Password reset requests</h3>
    {error && <p role="alert">{error} <button type="button" onClick={() => {setError("");setAttempt(value => value+1);}}>Retry</button></p>}
    {receipt ? <div role="status">
      <p>Password reset for <strong>{receipt.email}</strong>.</p>
      <p>Give the verified user this temporary password and private code. The code expires in 30 minutes.</p>
      <label>Temporary password<input readOnly value={receipt.temporaryPassword} /></label>
      <label>One-time reset code<input readOnly value={receipt.resetCode} onFocus={e => e.target.select()} /></label>
    </div> : <>
      {!rows && !error && <p>Loading requests…</p>}
      {rows?.length === 0 && <p>{requestId ? "This request is unavailable." : "No pending requests."}</p>}
      {rows?.map(row => <div className="resetRequestRow" key={row.id}>
        <strong>{row.full_name}</strong><small>{row.email} · {row.role}</small>
        {row.status === "PENDING" ? <button type="button" className="primary" disabled={busy} onClick={() => approve(row)}>Reset password</button> : <p>Already handled.</p>}
      </div>)}
    </>}
    <button type="button" className="secondary" disabled={busy} onClick={onBack}>Back to notifications</button>
  </section>;
}

