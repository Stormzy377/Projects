Auth.exigirLogin();

const estado = {
  viagens: [],
  rotas: [],
  veiculos: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  filtroStatus: "",
  filtroData: "",
  idExcluir: null,
};

const statusConfig = {
  agendada: { classe: "badge-info", label: "Agendada", icone: "fa-calendar" },
  em_curso: { classe: "badge-aviso", label: "Em Curso", icone: "fa-bus" },
  concluida: {
    classe: "badge-sucesso",
    label: "Concluída",
    icone: "fa-flag-checkered",
  },
  cancelada: { classe: "badge-perigo", label: "Cancelada", icone: "fa-ban" },
};

document.addEventListener("DOMContentLoaded", async () => {
  inicializar();
  configurarSidebar();
  configurarEventos();
  await Promise.all([carregarRotas(), carregarVeiculos()]);
  await carregarViagens();

  const c = JSON.parse(localStorage.getItem("carrinho") || "[]");
  const b = document.getElementById("badgeCarrinho");
  if (b) b.textContent = c.length;
});

function inicializar() {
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
    .getElementById("btnNovaViagem")
    .addEventListener("click", () => abrirModal());
  document
    .getElementById("btnFecharModal")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnCancelarModal")
    .addEventListener("click", fecharModal);
  document.getElementById("modalViagem").addEventListener("click", (e) => {
    if (e.target.id === "modalViagem") fecharModal();
  });
  document
    .getElementById("formViagem")
    .addEventListener("submit", salvarViagem);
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
    .addEventListener("click", excluirViagem);

  // Mostrar capacidade ao selecionar veículo
  document.getElementById("veiculo_id").addEventListener("change", (e) => {
    const v = estado.veiculos.find((v) => v.id == e.target.value);
    const info = document.getElementById("infoCapacidade");
    if (v) {
      document.getElementById("textoCapacidade").textContent =
        `Serão criados ${v.capacidade} lugares automaticamente para esta viagem`;
      info.style.display = "block";
    } else {
      info.style.display = "none";
    }
  });

  let t;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  document.getElementById("filtroStatus").addEventListener("change", (e) => {
    estado.filtroStatus = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  document.getElementById("filtroData").addEventListener("change", (e) => {
    estado.filtroData = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });
}

async function carregarRotas() {
  const resp = await Api.get("/rotas");
  if (resp.sucesso) {
    estado.rotas = resp.dados.filter((r) => r.ativo);
    const sel = document.getElementById("rota_id");
    estado.rotas.forEach((r) => {
      const opt = document.createElement("option");
      opt.value = r.id;
      opt.textContent = `${r.origem} → ${r.destino}`;
      sel.appendChild(opt);
    });
  }
}

async function carregarVeiculos() {
  const resp = await Api.get("/veiculos");
  if (resp.sucesso) {
    estado.veiculos = resp.dados.filter((v) => v.ativo);
    const sel = document.getElementById("veiculo_id");
    estado.veiculos.forEach((v) => {
      const opt = document.createElement("option");
      opt.value = v.id;
      opt.textContent = `${v.modelo} (${v.placa}) — ${v.capacidade} lugares`;
      sel.appendChild(opt);
    });
  }
}

async function carregarViagens() {
  try {
    const resp = await Api.get("/viagens");
    if (resp.sucesso) {
      estado.viagens = resp.dados;
      atualizarCards();
      renderizarTabela();
    } else Toast.erro("Erro ao carregar viagens");
  } catch {
    Toast.erro("Erro de conexão");
  }
}

function atualizarCards() {
  document.getElementById("statTotal").textContent = estado.viagens.length;
  document.getElementById("statAgendadas").textContent = estado.viagens.filter(
    (v) => v.status === "agendada",
  ).length;
  document.getElementById("statEmCurso").textContent = estado.viagens.filter(
    (v) => v.status === "em_curso",
  ).length;
  document.getElementById("statConcluidas").textContent = estado.viagens.filter(
    (v) => v.status === "concluida",
  ).length;
}

function renderizarTabela() {
  const tbody = document.getElementById("tabelaViagens");
  const usuario = Auth.getUsuario();

  let filtrados = estado.viagens.filter((v) => {
    const buscaOk =
      !estado.busca ||
      v.origem.toLowerCase().includes(estado.busca.toLowerCase()) ||
      v.destino.toLowerCase().includes(estado.busca.toLowerCase());
    const statusOk = !estado.filtroStatus || v.status === estado.filtroStatus;
    const dataOk =
      !estado.filtroData ||
      v.data_viagem?.substring(0, 10) === estado.filtroData;
    return buscaOk && statusOk && dataOk;
  });

  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, inicio + estado.itensPorPagina);

  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} viagem(ns)`;
  renderizarPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="9"><div class="estado-vazio">
            <i class="fa-solid fa-calendar-xmark"></i>
            <p>Nenhuma viagem encontrada</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = pagina
    .map((v, i) => {
      const s = statusConfig[v.status] || statusConfig.agendada;
      return `
        <tr>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${inicio + i + 1}
            </td>
            <td>
                <div>
                    <strong>${escaparHTML(v.origem)}</strong>
                    <i class="fa-solid fa-arrow-right"
                       style="margin:0 6px;color:var(--cor-texto-claro);font-size:10px"></i>
                    <strong>${escaparHTML(v.destino)}</strong>
                </div>
            </td>
            <td>${formatarData(v.data_viagem)}</td>
            <td>
                <span style="display:flex;align-items:center;gap:4px">
                    <i class="fa-solid fa-clock"
                       style="color:var(--cor-texto-claro);font-size:11px"></i>
                    ${v.hora_partida?.substring(0, 5)}
                </span>
            </td>
            <td>
                <div>
                    <div style="font-size:var(--tamanho-sm)">${escaparHTML(v.modelo)}</div>
                    <div style="font-size:var(--tamanho-xs);color:var(--cor-texto-claro)">
                        ${escaparHTML(v.placa)}
                    </div>
                </div>
            </td>
            <td>
                <span class="badge ${
                  parseInt(v.lugares_disponiveis) > 0
                    ? "badge-sucesso"
                    : "badge-perigo"
                }">
                    <i class="fa-solid fa-chair"></i>
                    ${v.lugares_disponiveis} livres
                </span>
            </td>
            <td><strong>${formatarMoeda(v.preco)}</strong></td>
            <td>
                <span class="badge ${s.classe}">
                    <i class="fa-solid ${s.icone}"></i>
                    ${s.label}
                </span>
            </td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalEditar(${v.id})" title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    <button class="btn btn-primario btn-sm"
                            onclick="window.location.href='reservas.html'"
                            title="Reservar lugar">
                        <i class="fa-solid fa-ticket"></i>
                    </button>
                    ${
                      usuario?.perfil === "admin"
                        ? `
                    <button class="btn btn-perigo btn-sm"
                            onclick="confirmarExclusao(${v.id})" title="Excluir">
                        <i class="fa-solid fa-trash"></i>
                    </button>`
                        : ""
                    }
                </div>
            </td>
        </tr>`;
    })
    .join("");
}

function renderizarPaginacao(total) {
  const tp = Math.ceil(total / estado.itensPorPagina);
  const div = document.getElementById("botoesPaginacao");
  if (tp <= 1) {
    div.innerHTML = "";
    return;
  }
  let h = `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})"
        ${estado.paginaAtual === 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>`;
  for (let i = 1; i <= tp; i++) {
    if (i === 1 || i === tp || Math.abs(i - estado.paginaAtual) <= 1)
      h += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}"
                onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      h += `<button class="paginacao-btn" disabled>...</button>`;
  }
  h += `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})"
        ${estado.paginaAtual === tp ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>`;
  div.innerHTML = h;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.viagens.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function abrirModal(viagem = null) {
  document.getElementById("formViagem").reset();
  document.getElementById("viagemId").value = "";
  document.getElementById("infoCapacidade").style.display = "none";
  ["Rota_id", "Veiculo_id", "Data_viagem", "Hora_partida", "Preco"].forEach(
    (c) => {
      const el = document.getElementById(`erro${c}`);
      const input = document.getElementById(c.toLowerCase());
      if (el) el.textContent = "";
      if (input) input.classList.remove("erro");
    },
  );

  if (viagem) {
    document.getElementById("modalTitulo").textContent = "Editar Viagem";
    document.getElementById("modalIcone").className =
      "fa-solid fa-calendar-pen";
    document.getElementById("viagemId").value = viagem.id;
    document.getElementById("rota_id").value = viagem.rota_id;
    document.getElementById("veiculo_id").value = viagem.veiculo_id;
    document.getElementById("data_viagem").value =
      viagem.data_viagem?.substring(0, 10);
    document.getElementById("hora_partida").value =
      viagem.hora_partida?.substring(0, 5);
    document.getElementById("preco").value = viagem.preco;
    document.getElementById("status").value = viagem.status;
    document.getElementById("grupoStatus").style.display = "block";
  } else {
    document.getElementById("modalTitulo").textContent = "Nova Viagem";
    document.getElementById("modalIcone").className =
      "fa-solid fa-calendar-plus";
    document.getElementById("grupoStatus").style.display = "none";
  }

  document.getElementById("modalViagem").classList.add("aberto");
}

function abrirModalEditar(id) {
  const v = estado.viagens.find((v) => v.id === id);
  if (v) abrirModal(v);
}

function fecharModal() {
  document.getElementById("modalViagem").classList.remove("aberto");
}

function confirmarExclusao(id) {
  estado.idExcluir = id;
  document.getElementById("modalConfirmar").classList.add("aberto");
}

function fecharModalConfirmar() {
  estado.idExcluir = null;
  document.getElementById("modalConfirmar").classList.remove("aberto");
}

async function salvarViagem(e) {
  e.preventDefault();
  const id = document.getElementById("viagemId").value;
  const rota_id = document.getElementById("rota_id").value;
  const veiculo_id = document.getElementById("veiculo_id").value;
  const data_viagem = document.getElementById("data_viagem").value;
  const hora_partida = document.getElementById("hora_partida").value;
  const preco = document.getElementById("preco").value;
  const status = document.getElementById("status").value;

  let valido = true;
  if (!rota_id) {
    mostrarErro("Rota_id", "Selecione a rota");
    valido = false;
  }
  if (!veiculo_id) {
    mostrarErro("Veiculo_id", "Selecione o veículo");
    valido = false;
  }
  if (!data_viagem) {
    mostrarErro("Data_viagem", "Informe a data");
    valido = false;
  }
  if (!hora_partida) {
    mostrarErro("Hora_partida", "Informe a hora");
    valido = false;
  }
  if (!preco || preco <= 0) {
    mostrarErro("Preco", "Informe um preço válido");
    valido = false;
  }
  if (!valido) return;

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const dados = {
      rota_id,
      veiculo_id,
      data_viagem,
      hora_partida,
      preco,
      status,
    };
    const resp = id
      ? await Api.put(`/viagens/${id}`, dados)
      : await Api.post("/viagens", dados);

    if (resp.sucesso) {
      Toast.sucesso(resp.mensagem);
      fecharModal();
      await carregarViagens();
    } else Toast.erro(resp.mensagem);
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar';
  }
}

async function excluirViagem() {
  if (!estado.idExcluir) return;
  const btn = document.getElementById("btnConfirmarExclusao");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';
  try {
    const resp = await Api.delete(`/viagens/${estado.idExcluir}`);
    if (resp.sucesso) {
      Toast.sucesso("Viagem excluída com sucesso");
      fecharModalConfirmar();
      await carregarViagens();
    } else Toast.erro(resp.mensagem);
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

function formatarMoeda(v) {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
  }).format(v);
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
