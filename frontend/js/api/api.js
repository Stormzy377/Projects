const API_URL = "http://localhost:3000/api";

const Api = {
  // Retorna headers padrão com token JWT
  headers() {
    const token = localStorage.getItem("token");
    return {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  },

  // GET
  async get(endpoint) {
    const resp = await fetch(`${API_URL}${endpoint}`, {
      method: "GET",
      headers: this.headers(),
    });
    return resp.json();
  },

  // POST
  async post(endpoint, dados) {
    const resp = await fetch(`${API_URL}${endpoint}`, {
      method: "POST",
      headers: this.headers(),
      body: JSON.stringify(dados),
    });
    return resp.json();
  },

  // PUT
  async put(endpoint, dados) {
    const resp = await fetch(`${API_URL}${endpoint}`, {
      method: "PUT",
      headers: this.headers(),
      body: JSON.stringify(dados),
    });
    return resp.json();
  },

  // DELETE
  async delete(endpoint) {
    const resp = await fetch(`${API_URL}${endpoint}`, {
      method: "DELETE",
      headers: this.headers(),
    });
    return resp.json();
  },
};