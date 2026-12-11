Auth.exigirLogin();

const estado = {
  veiculos: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  filtroTipo: "",
  idExcluir: null,
};

document.addEventListener("DOMContentLoaded", () => {
  carregarUsuario();
  configurarSidebar();
  configurarEventos();
  carregarVeiculos();
});

function carregarUsuario() {
  const u = Auth.getUsuario();
  if (!u) return Auth.logout();
  document.getElementById("nomeUsuario").textContent = u.nome;
  document.getElementById("perfilUsuario").textContent = u.perfil;
  document.getElementById("avatarUsuario").textContent = u.nome
    .charAt(0)
    .toUpperCase();
  if (u.perfil === "admin")
    document.getElementById("secaoAdmin").style.display = "block";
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
  document
    .getElementById("btnNovoVeiculo")
    .addEventListener("click", () => abrirModal());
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
  document.getElementById("modalVeiculo").addEventListener("click", (e) => {
    if (e.target.id === "modalVeiculo") fecharModal();
  });
  document.getElementById("modalConfirmar").addEventListener("click", (e) => {
    if (e.target.id === "modalConfirmar") fecharModalConfirmar();
  });
  document
    .getElementById("formVeiculo")
    .addEventListener("submit", salvarVeiculo);
  document
    .getElementById("btnConfirmarExclusao")
    .addEventListener("click", excluirVeiculo);

  let timeout;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  document.getElementById("filtroTipo").addEventListener("change", (e) => {
    estado.filtroTipo = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });
}

async function carregarVeiculos() {
  try {
    const resp = await Api.get("/veiculos");
    if (resp.sucesso) {
      estado.veiculos = resp.dados;
      atualizarCards();
      renderizarTabela();
    } else {
      Toast.erro(resp.mensagem || "Erro ao carregar veículos");
    }
  } catch {
    Toast.erro("Erro de conexão com o servidor");
  }
}

function atualizarCards() {
  const ativos = estado.veiculos.filter((v) => v.ativo);
  const lugares = estado.veiculos.reduce(
    (s, v) => s + parseInt(v.capacidade || 0),
    0,
  );
  document.getElementById("statTotal").textContent = estado.veiculos.length;
  document.getElementById("statAtivos").textContent = ativos.length;
  document.getElementById("statLugares").textContent = lugares;
}

const tipoLabel = {
  onibus: "Ônibus",
  van: "Van",
  minibus: "Minibus",
  micro: "Micro",
};
const tipoIcone = {
  onibus: "fa-bus",
  van: "fa-van-shuttle",
  minibus: "fa-bus-simple",
  micro: "fa-car-side",
};

function renderizarTabela() {
  const tbody = document.getElementById("tabelaVeiculos");
  const usuario = Auth.getUsuario();

  let filtrados = estado.veiculos.filter((v) => {
    const buscaOk =
      !estado.busca ||
      v.placa.toLowerCase().includes(estado.busca.toLowerCase()) ||
      v.modelo.toLowerCase().includes(estado.busca.toLowerCase());
    const tipoOk = !estado.filtroTipo || v.tipo === estado.filtroTipo;
    return buscaOk && tipoOk;
  });

  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, inicio + estado.itensPorPagina);

  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} veículo(s)`;
  renderizarBotoesPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="estado-vazio">
            <i class="fa-solid fa-bus-slash"></i>
            <p>Nenhum veículo encontrado</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = pagina
    .map(
      (v, i) => `
        <tr>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">${inicio + i + 1}</td>
            <td>
                <div style="display:flex;align-items:center;gap:10px">
                    <div class="stat-icone azul" style="width:36px;height:36px;font-size:16px;border-radius:var(--raio-md)">
                        <i class="fa-solid ${tipoIcone[v.tipo] || "fa-bus"}"></i>
                    </div>
                    <strong>${escaparHTML(v.modelo)}</strong>
                </div>
            </td>
            <td><code style="background:var(--cor-fundo);padding:2px 8px;border-radius:var(--raio-sm);font-size:var(--tamanho-sm)">${escaparHTML(v.placa)}</code></td>
            <td><span class="badge badge-info">${tipoLabel[v.tipo] || v.tipo}</span></td>
            <td>
                <div style="display:flex;align-items:center;gap:6px">
                    <i class="fa-solid fa-chair" style="color:var(--cor-texto-claro);font-size:12px"></i>
                    <strong>${v.capacidade}</strong> lugares
                </div>
            </td>
            <td>
                <span class="badge ${v.ativo ? "badge-sucesso" : "badge-perigo"}">
                    <i class="fa-solid ${v.ativo ? "fa-circle-check" : "fa-circle-xmark"}"></i>
                    ${v.ativo ? "Activo" : "Inactivo"}
                </span>
            </td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm" onclick="abrirModalEditar(${v.id})" title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    ${
                      usuario?.perfil === "admin"
                        ? `
                    <button class="btn btn-perigo btn-sm" onclick="confirmarExclusao(${v.id},'${escaparHTML(v.modelo)}')" title="Excluir">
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

function renderizarBotoesPaginacao(total) {
  const totalPaginas = Math.ceil(total / estado.itensPorPagina);
  const container = document.getElementById("botoesPaginacao");
  if (totalPaginas <= 1) {
    container.innerHTML = "";
    return;
  }
  let html = `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})" ${estado.paginaAtual === 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>`;
  for (let i = 1; i <= totalPaginas; i++) {
    if (i === 1 || i === totalPaginas || Math.abs(i - estado.paginaAtual) <= 1)
      html += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}" onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      html += `<button class="paginacao-btn" disabled>...</button>`;
  }
  html += `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})" ${estado.paginaAtual === totalPaginas ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>`;
  container.innerHTML = html;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.veiculos.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function abrirModal(veiculo = null) {
  limparFormulario();
  if (veiculo) {
    document.getElementById("modalTitulo").textContent = "Editar Veículo";
    document.getElementById("modalIcone").className =
      "fa-solid fa-pen-to-square";
    document.getElementById("veiculoId").value = veiculo.id;
    document.getElementById("modelo").value = veiculo.modelo;
    document.getElementById("placa").value = veiculo.placa;
    document.getElementById("tipo").value = veiculo.tipo;
    document.getElementById("capacidade").value = veiculo.capacidade;
    document.getElementById("ativo").value = String(veiculo.ativo);
    document.getElementById("grupoAtivo").style.display = "block";
  } else {
    document.getElementById("modalTitulo").textContent = "Novo Veículo";
    document.getElementById("modalIcone").className = "fa-solid fa-bus-simple";
    document.getElementById("grupoAtivo").style.display = "none";
  }
  document.getElementById("modalVeiculo").classList.add("aberto");
  document.getElementById("modelo").focus();
}

function abrirModalEditar(id) {
  const v = estado.veiculos.find((v) => v.id === id);
  if (v) abrirModal(v);
}

function fecharModal() {
  document.getElementById("modalVeiculo").classList.remove("aberto");
  limparFormulario();
}

function limparFormulario() {
  document.getElementById("formVeiculo").reset();
  document.getElementById("veiculoId").value = "";
  ["Modelo", "Placa", "Tipo", "Capacidade"].forEach((c) => {
    const el = document.getElementById(`erro${c}`);
    const input = document.getElementById(c.toLowerCase());
    if (el) el.textContent = "";
    if (input) input.classList.remove("erro");
  });
}

function confirmarExclusao(id, nome) {
  estado.idExcluir = id;
  document.getElementById("nomeVeiculoExcluir").textContent = nome;
  document.getElementById("modalConfirmar").classList.add("aberto");
}

function fecharModalConfirmar() {
  estado.idExcluir = null;
  document.getElementById("modalConfirmar").classList.remove("aberto");
}

async function salvarVeiculo(e) {
  e.preventDefault();
  const id = document.getElementById("veiculoId").value;
  const modelo = document.getElementById("modelo").value.trim();
  const placa = document.getElementById("placa").value.trim();
  const tipo = document.getElementById("tipo").value;
  const capacidade = parseInt(document.getElementById("capacidade").value);
  const ativo = document.getElementById("ativo").value === "true";

  let valido = true;
  if (!modelo) {
    mostrarErro("Modelo", "Modelo é obrigatório");
    valido = false;
  }
  if (!placa) {
    mostrarErro("Placa", "Placa é obrigatória");
    valido = false;
  }
  if (!tipo) {
    mostrarErro("Tipo", "Selecione o tipo");
    valido = false;
  }
  if (!capacidade || capacidade < 1) {
    mostrarErro("Capacidade", "Capacidade inválida");
    valido = false;
  }
  if (!valido) return;

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const dados = { modelo, placa, tipo, capacidade, ativo };
    const resp = id
      ? await Api.put(`/veiculos/${id}`, dados)
      : await Api.post("/veiculos", dados);

    if (resp.sucesso) {
      Toast.sucesso(resp.mensagem);
      fecharModal();
      await carregarVeiculos();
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

async function excluirVeiculo() {
  if (!estado.idExcluir) return;
  const btn = document.getElementById("btnConfirmarExclusao");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';
  try {
    const resp = await Api.delete(`/veiculos/${estado.idExcluir}`);
    if (resp.sucesso) {
      Toast.sucesso("Veículo excluído com sucesso");
      fecharModalConfirmar();
      await carregarVeiculos();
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

function mostrarErro(campo, msg) {
  const el = document.getElementById(`erro${campo}`);
  const input = document.getElementById(campo.toLowerCase());
  if (el) el.textContent = msg;
  if (input) input.classList.add("erro");
}

function escaparHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}