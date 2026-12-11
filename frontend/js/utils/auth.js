const Auth = {
  salvar(token, usuario) {
    localStorage.setItem("token", token);
    localStorage.setItem("usuario", JSON.stringify(usuario));
  },

  getToken() {
    return localStorage.getItem("token");
  },

  getUsuario() {
    const u = localStorage.getItem("usuario");
    return u ? JSON.parse(u) : null;
  },

  estaLogado() {
    return !!this.getToken();
  },

  isAdmin() {
    const u = this.getUsuario();
    return u?.perfil === "admin";
  },

  logout() {
    localStorage.removeItem("token");
    localStorage.removeItem("usuario");
    window.location.href = "../pages/login.html";
  },

  // Redireciona para login se não estiver autenticado
  exigirLogin() {
    if (!this.estaLogado()) {
      window.location.href = "../pages/login.html";
    }
  },
};