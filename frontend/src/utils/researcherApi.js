const BASE_URL = "http://localhost:3000/api";

async function researcherRequest(path, options = {}) {
  const res = await fetch(
    `${BASE_URL}/researcher/${path}`,
    options
  );

  if (res.status === 204) return;

  const data = await res.json();

  if (!res.ok) {
    const error = new Error(
      data.error || "Request failed"
    );

    error.status = res.status;
    throw error;
  }

  return data;
}

export const researcherApi = {
  login: password =>
    researcherRequest("login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({ password })
    }),

  data: token =>
    researcherRequest("data", {
      headers: {
        Authorization: `Bearer ${token}`
      }
    }),

  logout: token =>
    researcherRequest("logout", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`
      }
    })
};