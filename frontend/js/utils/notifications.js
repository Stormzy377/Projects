const Toast = {
  container: null,

  init() {
    this.container = document.getElementById("toastContainer");
    if (!this.container) {
      this.container = document.createElement("div");
      this.container.className = "toast-container";
      this.container.id = "toastContainer";
      document.body.appendChild(this.container);
    }
  },

  mostrar(mensagem, tipo = "info", duracao = 4000) {
    this.init();

    const icones = {
      sucesso: "fa-circle-check",
      erro: "fa-circle-xmark",
      aviso: "fa-triangle-exclamation",
      info: "fa-circle-info",
    };

    const toast = document.createElement("div");
    toast.className = `toast toast-${tipo}`;
    toast.innerHTML = `
            <i class="fa-solid ${icones[tipo]}"></i>
            <span class="toast-mensagem">${mensagem}</span>
            <button class="toast-fechar" onclick="this.parentElement.remove()">
                <i class="fa-solid fa-xmark"></i>
            </button>
        `;

    this.container.appendChild(toast);

    setTimeout(() => {
      toast.classList.add("saindo");
      setTimeout(() => toast.remove(), 300);
    }, duracao);
  },

  sucesso: (msg) => Toast.mostrar(msg, "sucesso"),
  erro: (msg) => Toast.mostrar(msg, "erro"),
  aviso: (msg) => Toast.mostrar(msg, "aviso"),
  info: (msg) => Toast.mostrar(msg, "info"),
};