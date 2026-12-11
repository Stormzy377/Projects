Auth.exigirLogin();

// ── Estado da página ───────────────────────────
const estado = {
  clientes: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  somenteAtivos: true,
  idExcluir: null,
};

// ── Inicialização ──────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  carregarUsuario();
  configurarSidebar();
  configurarEventos();
  carregarClientes();
});

// ── Usuário logado ─────────────────────────────
function carregarUsuario() {
  const usuario = Auth.getUsuario();
  if (!usuario) return Auth.logout();

  document.getElementById("nomeUsuario").textContent = usuario.nome;
  document.getElementById("perfilUsuario").textContent = usuario.perfil;
  document.getElementById("avatarUsuario").textContent = usuario.nome
    .charAt(0)
    .toUpperCase();

  if (usuario.perfil === "admin") {
    document.getElementById("secaoAdmin").style.display = "block";
  }

  document.getElementById("btnLogout").addEventListener("click", () => {
    if (confirm("Deseja sair?")) Auth.logout();
  });
}

// ── Sidebar mobile ─────────────────────────────
function configurarSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");
  const btnToggle = document.getElementById("btnMenuToggle");

  btnToggle?.addEventListener("click", () => {
    sidebar.classList.toggle("aberta");
    overlay.classList.toggle("visivel");
  });
  overlay?.addEventListener("click", () => {
    sidebar.classList.remove("aberta");
    overlay.classList.remove("visivel");
  });
}

// ── Eventos ────────────────────────────────────
function configurarEventos() {
  // Abrir modal de novo cliente
  document
    .getElementById("btnNovoCliente")
    .addEventListener("click", () => abrirModal());

  // Fechar modais
  document
    .getElementById("btnFecharModal")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnCancelarModal")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnFecharConfirmar")
    .addEventListener("click", fecharModalConfirmar);
  document
    .getElementById("btnCancelarExclusao")
    .addEventListener("click", fecharModalConfirmar);

  // Fechar ao clicar fora
  document.getElementById("modalCliente").addEventListener("click", (e) => {
    if (e.target.id === "modalCliente") fecharModal();
  });
  document.getElementById("modalConfirmar").addEventListener("click", (e) => {
    if (e.target.id === "modalConfirmar") fecharModalConfirmar();
  });

  // Submit do formulário
  document
    .getElementById("formCliente")
    .addEventListener("submit", salvarCliente);

  // Confirmar exclusão
  document
    .getElementById("btnConfirmarExclusao")
    .addEventListener("click", excluirCliente);

  // Pesquisa com debounce
  let timeout;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  // Filtro activos/todos
  document
    .getElementById("btnFiltroAtivo")
    .addEventListener("click", toggleFiltroAtivo);
}

// ── Carregar clientes da API ───────────────────
async function carregarClientes() {
  try {
    const resp = await Api.get("/clientes");

    if (resp.sucesso) {
      estado.clientes = resp.dados;
      renderizarTabela();
    } else {
      Toast.erro(resp.mensagem || "Erro ao carregar clientes");
    }
  } catch {
    Toast.erro("Erro de conexão com o servidor");
  }
}

// ── Renderizar tabela com filtro e paginação ───
function renderizarTabela() {
  const tbody = document.getElementById("tabelaClientes");

  // Filtrar
  let filtrados = estado.clientes.filter((c) => {
    const buscaOk =
      !estado.busca ||
      c.nome.toLowerCase().includes(estado.busca.toLowerCase()) ||
      c.documento.toLowerCase().includes(estado.busca.toLowerCase());

    const ativoOk = !estado.somenteAtivos || c.ativo;

    return buscaOk && ativoOk;
  });

  // Paginação
  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const fim = inicio + estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, fim);

  // Atualizar info de paginação
  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} cliente(s)`;

  renderizarBotoesPaginacao(total);

  // Estado vazio
  if (!pagina.length) {
    tbody.innerHTML = `
            <tr><td colspan="8">
                <div class="estado-vazio">
                    <i class="fa-solid fa-users-slash"></i>
                    <p>Nenhum cliente encontrado</p>
                    <small>Tente ajustar os filtros ou cadastre um novo cliente</small>
                </div>
            </td></tr>`;
    return;
  }

  const usuario = Auth.getUsuario();

  tbody.innerHTML = pagina
    .map(
      (c, i) => `
        <tr>
            <td style="color: var(--cor-texto-claro); font-size: var(--tamanho-sm)">
                ${inicio + i + 1}
            </td>
            <td>
                <div style="display:flex; align-items:center; gap: 10px;">
                    <div class="avatar" style="width:32px;height:32px;font-size:12px;flex-shrink:0">
                        ${c.nome.charAt(0).toUpperCase()}
                    </div>
                    <strong>${escaparHTML(c.nome)}</strong>
                </div>
            </td>
            <td>
                <code style="background:var(--cor-fundo);padding:2px 8px;
                             border-radius:var(--raio-sm);font-size:var(--tamanho-sm)">
                    ${escaparHTML(c.documento)}
                </code>
            </td>
            <td>${c.email ? escaparHTML(c.email) : '<span style="color:var(--cor-texto-claro)">--</span>'}</td>
            <td>${c.telefone ? escaparHTML(c.telefone) : '<span style="color:var(--cor-texto-claro)">--</span>'}</td>
            <td>
                <span class="badge ${c.ativo ? "badge-sucesso" : "badge-perigo"}">
                    <i class="fa-solid ${c.ativo ? "fa-circle-check" : "fa-circle-xmark"}"></i>
                    ${c.ativo ? "Activo" : "Inactivo"}
                </span>
            </td>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${formatarData(c.criado_em)}
            </td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalEditar(${c.id})"
                            title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    ${
                      usuario?.perfil === "admin"
                        ? `
                    <button class="btn btn-perigo btn-sm"
                            onclick="confirmarExclusao(${c.id}, '${escaparHTML(c.nome)}')"
                            title="Excluir">
                        <i class="fa-solid fa-trash"></i>
                    </button>`
                        : ""
                    }
                </div>
            </td>
        </tr>
    `,
    )
    .join("");
}

// ── Paginação ──────────────────────────────────
function renderizarBotoesPaginacao(total) {
  const totalPaginas = Math.ceil(total / estado.itensPorPagina);
  const container = document.getElementById("botoesPaginacao");

  if (totalPaginas <= 1) {
    container.innerHTML = "";
    return;
  }

  let html = `
        <button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})"
                ${estado.paginaAtual === 1 ? "disabled" : ""}>
            <i class="fa-solid fa-chevron-left"></i>
        </button>`;

  for (let i = 1; i <= totalPaginas; i++) {
    if (
      i === 1 ||
      i === totalPaginas ||
      Math.abs(i - estado.paginaAtual) <= 1
    ) {
      html += `
                <button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}"
                        onclick="mudarPagina(${i})">${i}</button>`;
    } else if (Math.abs(i - estado.paginaAtual) === 2) {
      html += `<button class="paginacao-btn" disabled>...</button>`;
    }
  }

  html += `
        <button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})"
                ${estado.paginaAtual === totalPaginas ? "disabled" : ""}>
            <i class="fa-solid fa-chevron-right"></i>
        </button>`;

  container.innerHTML = html;
}

function mudarPagina(pagina) {
  const total = estado.clientes.length;
  const totalPaginas = Math.ceil(total / estado.itensPorPagina);
  if (pagina < 1 || pagina > totalPaginas) return;
  estado.paginaAtual = pagina;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Filtro activos ─────────────────────────────
function toggleFiltroAtivo() {
  estado.somenteAtivos = !estado.somenteAtivos;
  const btn = document.getElementById("btnFiltroAtivo");
  btn.innerHTML = estado.somenteAtivos
    ? '<i class="fa-solid fa-filter"></i> Activos'
    : '<i class="fa-solid fa-filter-circle-xmark"></i> Todos';
  btn.className = estado.somenteAtivos
    ? "btn btn-secundario btn-sm"
    : "btn btn-primario btn-sm";
  estado.paginaAtual = 1;
  renderizarTabela();
}

// ── Modal criar/editar ─────────────────────────
function abrirModal(cliente = null) {
  limparFormulario();

  const titulo = document.getElementById("modalTitulo");
  const icone = document.getElementById("modalIcone");

  if (cliente) {
    titulo.textContent = "Editar Cliente";
    icone.className = "fa-solid fa-user-pen";
    document.getElementById("clienteId").value = cliente.id;
    document.getElementById("nome").value = cliente.nome;
    document.getElementById("documento").value = cliente.documento;
    document.getElementById("telefone").value = cliente.telefone || "";
    document.getElementById("email").value = cliente.email || "";
  } else {
    titulo.textContent = "Novo Cliente";
    icone.className = "fa-solid fa-user-plus";
    document.getElementById("clienteId").value = "";
  }

  document.getElementById("modalCliente").classList.add("aberto");
  document.getElementById("nome").focus();
}

function abrirModalEditar(id) {
  const cliente = estado.clientes.find((c) => c.id === id);
  if (cliente) abrirModal(cliente);
}

function fecharModal() {
  document.getElementById("modalCliente").classList.remove("aberto");
  limparFormulario();
}

function limparFormulario() {
  document.getElementById("formCliente").reset();
  document.getElementById("clienteId").value = "";
  ["Nome", "Documento", "Telefone", "Email"].forEach((campo) => {
    const el = document.getElementById(`erro${campo}`);
    if (el) el.textContent = "";
    const input = document.getElementById(campo.toLowerCase());
    if (input) input.classList.remove("erro");
  });
}

// ── Modal confirmação exclusão ─────────────────
function confirmarExclusao(id, nome) {
  estado.idExcluir = id;
  document.getElementById("nomeClienteExcluir").textContent = nome;
  document.getElementById("modalConfirmar").classList.add("aberto");
}

function fecharModalConfirmar() {
  estado.idExcluir = null;
  document.getElementById("modalConfirmar").classList.remove("aberto");
}

// ── Salvar (criar ou editar) ───────────────────
async function salvarCliente(e) {
  e.preventDefault();

  const id = document.getElementById("clienteId").value;
  const nome = document.getElementById("nome").value.trim();
  const documento = document.getElementById("documento").value.trim();
  const telefone = document.getElementById("telefone").value.trim();
  const email = document.getElementById("email").value.trim();

  // Validação
  let valido = true;

  if (!nome) {
    mostrarErro("Nome", "Nome é obrigatório");
    valido = false;
  }
  if (!documento) {
    mostrarErro("Documento", "Documento é obrigatório");
    valido = false;
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    mostrarErro("Email", "E-mail inválido");
    valido = false;
  }

  if (!valido) return;

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const dados = { nome, documento, telefone, email };
    const resp = id
      ? await Api.put(`/clientes/${id}`, dados)
      : await Api.post("/clientes", dados);

    if (resp.sucesso) {
      Toast.sucesso(resp.mensagem);
      fecharModal();
      await carregarClientes();
    } else {
      Toast.erro(resp.mensagem || "Erro ao salvar cliente");
    }
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar';
  }
}

// ── Excluir ────────────────────────────────────
async function excluirCliente() {
  if (!estado.idExcluir) return;

  const btn = document.getElementById("btnConfirmarExclusao");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';

  try {
    const resp = await Api.delete(`/clientes/${estado.idExcluir}`);

    if (resp.sucesso) {
      Toast.sucesso("Cliente excluído com sucesso");
      fecharModalConfirmar();
      await carregarClientes();
    } else {
      Toast.erro(resp.mensagem || "Erro ao excluir cliente");
    }
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-trash"></i> Excluir';
  }
}

// ── Helpers ────────────────────────────────────
function mostrarErro(campo, mensagem) {
  const el = document.getElementById(`erro${campo}`);
  const input = document.getElementById(campo.toLowerCase());
  if (el) el.textContent = mensagem;
  if (input) input.classList.add("erro");
}

function formatarData(dataStr) {
  if (!dataStr) return "--";
  return new Date(dataStr).toLocaleDateString("pt-AO", {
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