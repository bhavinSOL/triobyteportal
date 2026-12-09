import PortalIcon from "./PortalIcon";
import ProjectDemo from "./ProjectDemo";
import { useState } from "react";
import { api, setToken, clearToken } from "../api";

import triobyteLogo from "../Triobyte.jpeg";
function Login({ onLogin }) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [loading, setLoading] = useState(false);

  async function login(e) {
    e.preventDefault();

    const cleanEmail = email.trim();

    if (!cleanEmail || !password) {
      setMessage("Please enter your company email and password.");
      return;
    }

    clearToken();

    setLoading(true);
    setMessage("");

    try {
      const data = await api("/auth/login", {
        method: "POST",
        body: {
          email: cleanEmail,
          password,
        },
      });

      if (!data.token) {
        throw new Error("Login succeeded but token was not returned.");
      }

      setToken(data.token);
      await onLogin();
    } catch (err) {
      clearToken();
      setMessage(err.message || "Invalid email or password");
    } finally {
      setLoading(false);
    }
  }

  async function forgotPassword() {
    const cleanEmail = email.trim();

    if (!cleanEmail) {
      setMessage("Enter your company email first.");
      return;
    }

    try {
      setMessage("");

      const result = await api("/auth/forgot-password", {
        method: "POST",
        body: {
          email: cleanEmail,
        },
      });

      setMessage(
        result.message || "Password reset request submitted."
      );
    } catch (err) {
      setMessage(
        err.message || "Unable to process request."
      );
    }
  }

  return (
    <div className="login loginLanding">
      <main className="loginShell" aria-labelledby="login-heading">
        <section className="loginIntro" aria-label="TrioByte Technology">
          <div className="loginBrandLockup">
            <img src={triobyteLogo} className="loginIntroLogo" alt="" />
            <div className="loginBrandText">
              <strong className="loginBrandName">TRIOBYTE</strong>
              <span className="loginBrandTagline">TECHNOLOGY</span>
            </div>
          </div>
          <div className="loginBrandMessage">
            <span className="loginKicker">One workspace. One flow.</span>
            <p className="loginHeadline">Work together.<br />Move forward.</p>
            <p className="loginTagline">Build. Collaborate. Grow.</p>
          </div>
          <div className="loginDemoAccess"><ProjectDemo /></div>
        </section>
        <section className="loginCard">
          <h1 id="login-heading">Welcome back</h1>
          <p className="loginHint">Sign in to your company portal</p>
          <form
            onSubmit={login}
            autoComplete="on"
          >

            <input
              type="email"
              name="company-login-email"
              aria-label="Company email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Company email"
              autoComplete="username"
              spellCheck="false"
            />

            <div className="loginPasswordField">
              <input
                type={showPassword ? "text" : "password"}
                name="company-login-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Password"
                autoComplete="current-password"
                aria-label="Password"
              />
              <button
                type="button"
                className="loginPasswordToggle"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                title={showPassword ? "Hide password" : "Show password"}
              >
                <PortalIcon name={showPassword ? "Hide password" : "Show password"} size={18} />
              </button>
            </div>

            <button
              type="submit"
              disabled={loading}
            >
              {loading
                ? "Signing In..."
                : "Sign In"}
            </button>

          </form>

          <button
            type="button"
            className="link"
            onClick={forgotPassword}
          >
            Forgot Password?
          </button>

          {message && (
            <div className="notice" role="status">
              {message}
            </div>
          )}

        </section>
      </main>
    </div>
  );
}

export default Login;
