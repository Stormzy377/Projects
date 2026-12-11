// Redirecionar se já estiver logado
if (localStorage.getItem("token")) {
  window.location.href = "dashboard.html";
}

// Elementos do DOM
const formLogin = document.getElementById("formLogin");
const inputEmail = document.getElementById("email");
const inputSenha = document.getElementById("senha");
const btnLogin = document.getElementById("btnLogin");
const toggleSenha = document.getElementById("toggleSenha");
const iconeSenha = document.getElementById("iconeSenha");
const alertaBloqueio = document.getElementById("alertaBloqueio");
const mensagemBloqueio = document.getElementById("mensagemBloqueio");

// Toggle mostrar/ocultar senha
toggleSenha.addEventListener("click", () => {
  const tipo = inputSenha.type === "password" ? "text" : "password";
  inputSenha.type = tipo;
  iconeSenha.className =
    tipo === "password" ? "fa-solid fa-eye" : "fa-solid fa-eye-slash";
});

// Limpar erro ao digitar
inputEmail.addEventListener("input", () => limparErro("email"));
inputSenha.addEventListener("input", () => limparErro("senha"));

function limparErro(campo) {
  const el = document.getElementById(
    `erro${campo.charAt(0).toUpperCase() + campo.slice(1)}`,
  );
  if (el) el.textContent = "";
  const input = document.getElementById(campo);
  if (input) input.classList.remove("erro");
}

function mostrarErro(campo, mensagem) {
  const el = document.getElementById(
    `erro${campo.charAt(0).toUpperCase() + campo.slice(1)}`,
  );
  if (el) el.textContent = mensagem;
  const input = document.getElementById(campo);
  if (input) input.classList.add("erro");
}

function setCarregando(ativo) {
  btnLogin.disabled = ativo;
  btnLogin.innerHTML = ativo
    ? '<i class="fa-solid fa-spinner fa-spin"></i> Entrando...'
    : '<i class="fa-solid fa-right-to-bracket"></i> Entrar no Sistema';
}

// Submit do formulário
formLogin.addEventListener("submit", async (e) => {
  e.preventDefault();

  const email = inputEmail.value.trim();
  const senha = inputSenha.value;

  // Validação frontend (RF004)
  let valido = true;

  if (!email) {
    mostrarErro("email", "E-mail é obrigatório");
    valido = false;
  } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mostrarErro("email", "E-mail inválido");
    valido = false;
  }

  if (!senha) {
    mostrarErro("senha", "Senha é obrigatória");
    valido = false;
  }

  if (!valido) return;

  setCarregando(true);
  alertaBloqueio.style.display = "none";

  try {
    const resposta = await Api.post("/auth/login", { email, senha });

    if (resposta.sucesso) {
      // Guardar token e dados do usuário
      localStorage.setItem("token", resposta.dados.token);
      localStorage.setItem("usuario", JSON.stringify(resposta.dados.usuario));

      Toast.sucesso("Login realizado com sucesso!");

      // Redirecionar para o dashboard
      setTimeout(() => {
        window.location.href = "dashboard.html";
      }, 800);
    } else {
      const msg = resposta.mensagem || "Credenciais inválidas";

      if (msg.toLowerCase().includes("bloqueada")) {
        alertaBloqueio.style.display = "flex";
        mensagemBloqueio.textContent = msg;
      } else {
        Toast.erro(msg);
        inputSenha.value = "";
        inputSenha.focus();
      }
    }
  } catch (erro) {
    Toast.erro("Erro de conexão. Verifique se o servidor está activo.");
  } finally {
    setCarregando(false);
  }
});