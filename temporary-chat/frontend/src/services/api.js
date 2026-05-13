const API_URL = import.meta.env.VITE_API_URL || "http://localhost:3000";

async function parseResponse(response) {
  const contentType = response.headers.get("content-type") || "";
  const isJson = contentType.includes("application/json");
  const payload = isJson ? await response.json() : null;

  if (!response.ok) {
    const message = payload?.error?.message || `Request failed with status ${response.status}`;
    throw new Error(message);
  }

  return payload;
}

async function request(path, options = {}) {
  const response = await fetch(`${API_URL}${path}`, {
    headers: {
      "Content-Type": "application/json",
      ...(options.headers || {})
    },
    ...options
  });

  return parseResponse(response);
}

export function createRoom(payload) {
  return request("/api/rooms", {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getRoomStatus(slug) {
  return request(`/api/rooms/${encodeURIComponent(slug)}/status`, {
    method: "GET"
  });
}

export function joinRoom(slug, payload) {
  return request(`/api/rooms/${encodeURIComponent(slug)}/join`, {
    method: "POST",
    body: JSON.stringify(payload)
  });
}

export function getRoomMessages(slug, sessionId) {
  return request(`/api/rooms/${encodeURIComponent(slug)}/messages`, {
    method: "GET",
    headers: {
      Authorization: `Bearer ${sessionId}`
    }
  });
}
