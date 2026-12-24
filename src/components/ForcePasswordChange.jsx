import { useEffect, useState } from "react";
import { api, clearToken, setToken } from "../api";
import triobyteLogo from "../Triobyte.jpeg";

function ForcePasswordChange({
  me,
  onPasswordChanged
}) {
  const [newPassword, setNewPassword] =
    useState("");

  const [confirmPassword, setConfirmPassword] =
    useState("");

  const [message, setMessage] =
    useState("");

  const [loading, setLoading] =
    useState(false);

  useEffect(() => {
    if (message !== "Password created successfully.") return;
    const timer = window.setTimeout(() => {
      setMessage("");
    }, 3000);
    return () => window.clearTimeout(timer);
  }, [message]);

  async function updatePassword(e) {
    e.preventDefault();

    setMessage("");

    if (newPassword.length < 6) {
      setMessage(
        "Password must be at least 6 characters."
      );

      return;
    }

    if (
      newPassword !== confirmPassword
    ) {
      setMessage(
        "Passwords do not match."
      );

      return;
    }

    setLoading(true);

    try {
      const changed = await api(
        "/api/settings/password",
        {
          method: "PUT",

          body: {
            currentPassword: "",
            newPassword
          }
        }
      );

      if (changed.token) setToken(changed.token);
      setMessage(
        "Password created successfully."
      );

      await onPasswordChanged();

    } catch (err) {
      setMessage(
        err.message ||
        "Unable to update password."
      );
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="login">
      <div className="loginCard">

        <img
          src={triobyteLogo}
          className="loginLogo"
        />

        <h1>Create new password</h1>

        <p>
          Create a personal password to finish signing in.
        </p>

        <form
          onSubmit={updatePassword}
        >
          <input
            type="password" autoComplete="new-password"
            placeholder="Create new password"
            value={newPassword}
            onChange={(e) =>
              setNewPassword(
                e.target.value
              )
            }
          />

          <input
            type="password" autoComplete="new-password"
            placeholder="Confirm new password"
            value={confirmPassword}
            onChange={(e) =>
              setConfirmPassword(
                e.target.value
              )
            }
          />

          <button
            type="submit"
            disabled={loading}
          >
            {loading
              ? "Updating..."
              : "Continue to Portal"}
          </button>
        </form>

        {message && (
          <div className="notice">
            {message}
          </div>
        )}

        <button
          type="button"
          className="link"
          onClick={() => {
            clearToken();
            window.location.reload();
          }}
        >
          Back to Login
        </button>

      </div>
    </div>
  );
}

export default ForcePasswordChange;
