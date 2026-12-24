import { clearWorkspaceCache, invalidateWorkspace, readWorkspace } from "./workspaceCache";

export const API_BASE =
  import.meta.env.VITE_API_URL || "https://triobyte-portal.onrender.com";

export const getToken = () =>
  localStorage.getItem("tb_token");

export function setToken(token) {
  clearWorkspaceCache();
  localStorage.setItem("tb_token", token);
}

export function clearToken() {
  clearWorkspaceCache();
  localStorage.removeItem("tb_token");
}

export async function api(path, options = {}) {
  const token = getToken();
  const { revalidate = false, ...request } = options;
  const method = (request.method || "GET").toUpperCase();
  if (method === "GET" && !request.signal && !request.headers) {
    return readWorkspace(path, token, () => send(path, request, token), revalidate);
  }
  const result = await send(path, request, token);
  if (token && token === getToken() && method !== "GET") {
    invalidateWorkspace(path);
    if (!path.startsWith("/api/chat/") && !path.startsWith("/api/notifications/")) {
      localStorage.setItem("tb_workspace_change", JSON.stringify({path, time: Date.now()}));
    }
  }
  return result;
}

async function send(path, options, token) {
  const isFormData = typeof FormData !== "undefined" && options.body instanceof FormData;

  let response;

  try {
    const headers = {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(options.headers || {}),
    };

    // Let the browser set the multipart boundary for FormData.
    if (!isFormData) {
      headers["Content-Type"] = headers["Content-Type"] || "application/json";
    }

    const { responseType, ...request } = options;
    response = await fetch(`${API_BASE}${path}`, {
      ...request,
      headers,
      body:
        options.body &&
        typeof options.body !== "string" &&
        !isFormData
          ? JSON.stringify(options.body)
          : options.body,
    });
  } catch {
    throw new Error(
      "Cannot connect to the backend. Check that the published backend is available."
    );
  }

  if (getToken() !== token) throw new Error("Session changed.");
  if (response.ok && options.responseType === "blob") {
    if (!response.headers.get("content-type")?.includes("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet")) {
      throw new Error("The server did not return an Excel workbook.");
    }
    return response.blob();
  }
  const data = await response.json().catch(() => ({}));

  if (!response.ok) {
    const error = new Error(
      data.message ||
      data.error ||
      `Request failed (${response.status})`
    );
    error.status = response.status;
    error.code = data.code;
    if (token && response.status === 401 && path.startsWith("/api/") && getToken() === token) {
      clearToken();
      window.dispatchEvent(new Event("tb-session-ended"));
    }
    throw error;
  }

  return data;
}
