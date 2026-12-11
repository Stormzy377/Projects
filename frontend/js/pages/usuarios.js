Auth.exigirLogin();

// Apenas admins podem aceder esta página
const usuarioLogado = Auth.getUsuario();
if (usuarioLogado?.perfil !== "admin") {
  window.location.href = "dashboard.html";
}

const estado = {
  usuarios: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  filtroPerfil: "",
  idExcluir: null,
};

document.addEventListener("DOMContentLoaded", () => {
  inicializarUsuario();
  configurarSidebar();
  configurarEventos();
  carregarUsuarios();

  const c = JSON.parse(localStorage.getItem("carrinho") || "[]");
  const b = document.getElementById("badgeCarrinho");
  if (b) b.textContent = c.length;
});

function inicializarUsuario() {
  const u = Auth.getUsuario();
  if (!u) return Auth.logout();
  document.getElementById("nomeUsuario").textContent = u.nome;
  document.getElementById("perfilUsuario").textContent = u.perfil;
  document.getElementById("avatarUsuario").textContent = u.nome
    .charAt(0)
    .toUpperCase();
  document.getElementById("btnLogout").addEventListener("click", () => {
    if (confirm("Deseja sair?")) Auth.logout();
  });
}

function configurarSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  document.getElementById("btnMenuToggle")?.addEventListener("click", () => {
    sidebar.classList.toggle("aberta");
    overlay.classList.toggle("visivel");
  });
  overlay?.addEventListener("click", () => {
    sidebar.classList.remove("aberta");
    overlay.classList.remove("visivel");
  });
}

function configurarEventos() {
  // Modal utilizador
  document
    .getElementById("btnNovoUsuario")
    .addEventListener("click", () => abrirModal());
  document
    .getElementById("btnFecharModal")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnCancelarModal")
    .addEventListener("click", fecharModal);
  document.getElementById("modalUsuario").addEventListener("click", (e) => {
    if (e.target.id === "modalUsuario") fecharModal();
  });
  document
    .getElementById("formUsuario")
    .addEventListener("submit", salvarUsuario);

  // Toggle senha
  document.getElementById("toggleSenha").addEventListener("click", () => {
    const input = document.getElementById("senha");
    const icone = document.getElementById("iconeSenha");
    const visivel = input.type === "text";
    input.type = visivel ? "password" : "text";
    icone.className = visivel ? "fa-solid fa-eye" : "fa-solid fa-eye-slash";
  });

  // Modal exclusão
  document
    .getElementById("btnFecharConfirmar")
    .addEventListener("click", fecharModalConfirmar);
  document
    .getElementById("btnCancelarExclusao")
    .addEventListener("click", fecharModalConfirmar);
  document.getElementById("modalConfirmar").addEventListener("click", (e) => {
    if (e.target.id === "modalConfirmar") fecharModalConfirmar();
  });
  document
    .getElementById("btnConfirmarExclusao")
    .addEventListener("click", excluirUsuario);

  // Modal senha
  document
    .getElementById("btnFecharSenha")
    .addEventListener("click", fecharModalSenha);
  document
    .getElementById("btnCancelarSenha")
    .addEventListener("click", fecharModalSenha);
  document.getElementById("modalSenha").addEventListener("click", (e) => {
    if (e.target.id === "modalSenha") fecharModalSenha();
  });
  document
    .getElementById("btnSalvarSenha")
    .addEventListener("click", salvarNovaSenha);

  // Pesquisa
  let timeout;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  // Filtro perfil
  document.getElementById("filtroPerfil").addEventListener("change", (e) => {
    estado.filtroPerfil = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });
}

async function carregarUsuarios() {
  try {
    const resp = await Api.get("/usuarios");
    if (resp.sucesso) {
      estado.usuarios = resp.dados;
      atualizarCards();
      renderizarTabela();
    } else {
      Toast.erro(resp.mensagem || "Erro ao carregar utilizadores");
    }
  } catch {
    Toast.erro("Erro de conexão");
  }
}

function atualizarCards() {
  const admins = estado.usuarios.filter((u) => u.perfil === "admin");
  const operadores = estado.usuarios.filter((u) => u.perfil === "operador");
  const ativos = estado.usuarios.filter((u) => u.ativo);

  document.getElementById("statTotal").textContent = estado.usuarios.length;
  document.getElementById("statAdmins").textContent = admins.length;
  document.getElementById("statOperadores").textContent = operadores.length;
  document.getElementById("statAtivos").textContent = ativos.length;
}

function renderizarTabela() {
  const tbody = document.getElementById("tabelaUsuarios");
  const eu = Auth.getUsuario();

  let filtrados = estado.usuarios.filter((u) => {
    const buscaOk =
      !estado.busca ||
      u.nome.toLowerCase().includes(estado.busca.toLowerCase()) ||
      u.email.toLowerCase().includes(estado.busca.toLowerCase());
    const perfilOk = !estado.filtroPerfil || u.perfil === estado.filtroPerfil;
    return buscaOk && perfilOk;
  });

  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, inicio + estado.itensPorPagina);

  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} utilizador(es)`;
  renderizarPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="8">
            <div class="estado-vazio">
                <i class="fa-solid fa-users-slash"></i>
                <p>Nenhum utilizador encontrado</p>
            </div></td></tr>`;
    return;
  }

  tbody.innerHTML = pagina
    .map(
      (u, i) => `
        <tr>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${inicio + i + 1}
            </td>
            <td>
                <div style="display:flex;align-items:center;gap:10px">
                    <div class="avatar"
                         style="width:32px;height:32px;font-size:12px;flex-shrink:0;
                                background:${
                                  u.perfil === "admin"
                                    ? "var(--cor-primaria)"
                                    : "var(--cor-sucesso)"
                                }">
                        ${u.nome.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <strong>${escaparHTML(u.nome)}</strong>
                        ${
                          u.id === eu?.id
                            ? '<span class="badge badge-info" style="margin-left:6px">Você</span>'
                            : ""
                        }
                    </div>
                </div>
            </td>
            <td style="color:var(--cor-texto-claro)">${escaparHTML(u.email)}</td>
            <td>
                <span class="badge ${
                  u.perfil === "admin" ? "badge-info" : "badge-neutro"
                }">
                    <i class="fa-solid ${
                      u.perfil === "admin" ? "fa-user-shield" : "fa-user-tie"
                    }"></i>
                    ${u.perfil === "admin" ? "Administrador" : "Operador"}
                </span>
            </td>
            <td>
                <span class="badge ${u.ativo ? "badge-sucesso" : "badge-perigo"}">
                    <i class="fa-solid ${
                      u.ativo ? "fa-circle-check" : "fa-circle-xmark"
                    }"></i>
                    ${u.ativo ? "Activo" : "Inactivo"}
                </span>
            </td>
            <td>
                ${
                  u.tentativas > 0
                    ? `<span class="badge ${
                        u.tentativas >= 5 ? "badge-perigo" : "badge-aviso"
                      }">
                            <i class="fa-solid fa-triangle-exclamation"></i>
                            ${u.tentativas}
                       </span>`
                    : '<span style="color:var(--cor-texto-claro)">--</span>'
                }
            </td>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${formatarData(u.criado_em)}
            </td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalEditar(${u.id})"
                            title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalSenha(${u.id})"
                            title="Redefinir senha">
                        <i class="fa-solid fa-key"></i>
                    </button>
                    ${
                      u.id !== eu?.id
                        ? `
                    <button class="btn btn-perigo btn-sm"
                            onclick="confirmarExclusao(${u.id},'${escaparHTML(u.nome)}')"
                            title="Excluir">
                        <i class="fa-solid fa-trash"></i>
                    </button>`
                        : ""
                    }
                </div>
            </td>
        </tr>`,
    )
    .join("");
}

function renderizarPaginacao(total) {
  const totalPaginas = Math.ceil(total / estado.itensPorPagina);
  const container = document.getElementById("botoesPaginacao");
  if (totalPaginas <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = `<button class="paginacao-btn"
        onclick="mudarPagina(${estado.paginaAtual - 1})"
        ${estado.paginaAtual === 1 ? "disabled" : ""}>
        <i class="fa-solid fa-chevron-left"></i></button>`;

  for (let i = 1; i <= totalPaginas; i++) {
    if (i === 1 || i === totalPaginas || Math.abs(i - estado.paginaAtual) <= 1)
      html += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}"
                onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      html += `<button class="paginacao-btn" disabled>...</button>`;
  }

  html += `<button class="paginacao-btn"
        onclick="mudarPagina(${estado.paginaAtual + 1})"
        ${estado.paginaAtual === totalPaginas ? "disabled" : ""}>
        <i class="fa-solid fa-chevron-right"></i></button>`;

  container.innerHTML = html;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.usuarios.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Modal Criar / Editar ───────────────────────
function abrirModal(usuario = null) {
  limparFormulario();

  if (usuario) {
    document.getElementById("modalTitulo").textContent = "Editar Utilizador";
    document.getElementById("modalIcone").className = "fa-solid fa-user-pen";
    document.getElementById("usuarioId").value = usuario.id;
    document.getElementById("nome").value = usuario.nome;
    document.getElementById("email").value = usuario.email;
    document.getElementById("perfil").value = usuario.perfil;
    document.getElementById("ativo").value = String(usuario.ativo);

    // Na edição senha é opcional
    document.getElementById("senhaObrig").style.display = "none";
    document.getElementById("senha").placeholder =
      "Deixe em branco para manter";
    document.getElementById("grupoAtivo").style.display = "block";
  } else {
    document.getElementById("modalTitulo").textContent = "Novo Utilizador";
    document.getElementById("modalIcone").className = "fa-solid fa-user-plus";
    document.getElementById("senhaObrig").style.display = "inline";
    document.getElementById("senha").placeholder = "Mínimo 6 caracteres";
    document.getElementById("grupoAtivo").style.display = "none";
  }

  document.getElementById("modalUsuario").classList.add("aberto");
  document.getElementById("nome").focus();
}

function abrirModalEditar(id) {
  const u = estado.usuarios.find((u) => u.id === id);
  if (u) abrirModal(u);
}

function fecharModal() {
  document.getElementById("modalUsuario").classList.remove("aberto");
  limparFormulario();
}

function limparFormulario() {
  document.getElementById("formUsuario").reset();
  document.getElementById("usuarioId").value = "";
  ["Nome", "Email", "Senha", "Perfil"].forEach((c) => {
    const el = document.getElementById(`erro${c}`);
    const input = document.getElementById(c.toLowerCase());
    if (el) el.textContent = "";
    if (input) input.classList.remove("erro");
  });
}

// ── Modal Confirmação Exclusão ─────────────────
function confirmarExclusao(id, nome) {
  estado.idExcluir = id;
  document.getElementById("nomeUsuarioExcluir").textContent = nome;
  document.getElementById("modalConfirmar").classList.add("aberto");
}

function fecharModalConfirmar() {
  estado.idExcluir = null;
  document.getElementById("modalConfirmar").classList.remove("aberto");
}

// ── Modal Redefinir Senha ──────────────────────
function abrirModalSenha(id) {
  document.getElementById("senhaUsuarioId").value = id;
  document.getElementById("novaSenha").value = "";
  document.getElementById("confirmarSenha").value = "";
  document.getElementById("erroNovaSenha").textContent = "";
  document.getElementById("erroConfirmarSenha").textContent = "";
  document.getElementById("modalSenha").classList.add("aberto");
  document.getElementById("novaSenha").focus();
}

function fecharModalSenha() {
  document.getElementById("modalSenha").classList.remove("aberto");
}

// ── Salvar utilizador ──────────────────────────
async function salvarUsuario(e) {
  e.preventDefault();

  const id = document.getElementById("usuarioId").value;
  const nome = document.getElementById("nome").value.trim();
  const email = document.getElementById("email").value.trim();
  const senha = document.getElementById("senha").value;
  const perfil = document.getElementById("perfil").value;
  const ativo = document.getElementById("ativo").value === "true";

  // Validação
  let valido = true;

  if (!nome) {
    mostrarErro("Nome", "Nome é obrigatório");
    valido = false;
  }
  if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mostrarErro("Email", "E-mail inválido");
    valido = false;
  }
  if (!id && !senha) {
    mostrarErro("Senha", "Senha é obrigatória");
    valido = false;
  }
  if (senha && senha.length < 6) {
    mostrarErro("Senha", "Senha deve ter pelo menos 6 caracteres");
    valido = false;
  }
  if (!perfil) {
    mostrarErro("Perfil", "Selecione um perfil");
    valido = false;
  }
  if (!valido) return;

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const dados = { nome, email, perfil, ativo };
    if (senha) dados.senha = senha;

    const resp = id
      ? await Api.put(`/usuarios/${id}`, dados)
      : await Api.post("/usuarios", dados);

    if (resp.sucesso) {
      Toast.sucesso(resp.mensagem);
      fecharModal();
      await carregarUsuarios();
    } else {
      Toast.erro(resp.mensagem || "Erro ao salvar");
    }
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar';
  }
}

// ── Excluir utilizador ─────────────────────────
async function excluirUsuario() {
  if (!estado.idExcluir) return;

  const btn = document.getElementById("btnConfirmarExclusao");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';

  try {
    const resp = await Api.delete(`/usuarios/${estado.idExcluir}`);
    if (resp.sucesso) {
      Toast.sucesso("Utilizador excluído com sucesso");
      fecharModalConfirmar();
      await carregarUsuarios();
    } else {
      Toast.erro(resp.mensagem);
    }
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-trash"></i> Excluir';
  }
}

// ── Redefinir senha ────────────────────────────
async function salvarNovaSenha() {
  const id = document.getElementById("senhaUsuarioId").value;
  const novaSenha = document.getElementById("novaSenha").value;
  const confirmarSenha = document.getElementById("confirmarSenha").value;

  let valido = true;

  if (!novaSenha || novaSenha.length < 6) {
    document.getElementById("erroNovaSenha").textContent =
      "Senha deve ter pelo menos 6 caracteres";
    valido = false;
  }
  if (novaSenha !== confirmarSenha) {
    document.getElementById("erroConfirmarSenha").textContent =
      "As senhas não coincidem";
    valido = false;
  }
  if (!valido) return;

  const btn = document.getElementById("btnSalvarSenha");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const resp = await Api.put(`/usuarios/${id}`, {
      senha: novaSenha,
      _redefinir: true,
    });

    if (resp.sucesso) {
      Toast.sucesso("Senha redefinida com sucesso");
      fecharModalSenha();
    } else {
      Toast.erro(resp.mensagem || "Erro ao redefinir senha");
    }
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-key"></i> Redefinir';
  }
}

// ── Helpers ────────────────────────────────────
function mostrarErro(campo, mensagem) {
  const el = document.getElementById(`erro${campo}`);
  const input = document.getElementById(campo.toLowerCase());
  if (el) el.textContent = mensagem;
  if (input) input.classList.add("erro");
}

function formatarData(d) {
  if (!d) return "--";
  return new Date(d).toLocaleDateString("pt-AO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function escaparHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
