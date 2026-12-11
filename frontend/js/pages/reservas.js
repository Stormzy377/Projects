Auth.exigirLogin();

// ── Estado global ──────────────────────────────
const estado = {
  // Lista
  reservas: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  filtroStatus: "",
  idCancelar: null,

  // Nova reserva
  viagemSelecionada: null,
  lugares: [],
  lugaresSelecionados: [],
  clientes: [],
};

// ── Init ───────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  inicializar();
  configurarSidebar();
  configurarAbas();
  configurarEventosLista();
  configurarEventosNovaReserva();
  carregarReservas();
  carregarClientes();
  atualizarBadges();

  // Data padrão = hoje
  const filtroData = document.getElementById("filtroData");
  if (filtroData) filtroData.valueAsDate = new Date();
});

// ── Utilizador ────────────────────────────────
function inicializar() {
  const u = Auth.getUsuario();
  if (!u) return Auth.logout();

  const nomeUsuario = document.getElementById("nomeUsuario");
  const perfilUsuario = document.getElementById("perfilUsuario");
  const avatarUsuario = document.getElementById("avatarUsuario");
  const secaoAdmin = document.getElementById("secaoAdmin");
  const btnLogout = document.getElementById("btnLogout");

  if (nomeUsuario) nomeUsuario.textContent = u.nome;
  if (perfilUsuario) perfilUsuario.textContent = u.perfil;
  if (avatarUsuario) avatarUsuario.textContent = u.nome.charAt(0).toUpperCase();

  if (u.perfil === "admin" && secaoAdmin) {
    secaoAdmin.style.display = "block";
  }

  btnLogout?.addEventListener("click", () => {
    if (confirm("Deseja sair?")) Auth.logout();
  });
}

// ── Sidebar ───────────────────────────────────
function configurarSidebar() {
  const sidebar = document.getElementById("sidebar");
  const overlay = document.getElementById("sidebarOverlay");

  document.getElementById("btnMenuToggle")?.addEventListener("click", () => {
    sidebar?.classList.toggle("aberta");
    overlay?.classList.toggle("visivel");
  });

  overlay?.addEventListener("click", () => {
    sidebar?.classList.remove("aberta");
    overlay?.classList.remove("visivel");
  });
}

// ── Sistema de Abas ───────────────────────────
function configurarAbas() {
  document.querySelectorAll(".aba-btn").forEach((btn) => {
    btn.addEventListener("click", () => mudarAba(btn.dataset.aba));
  });

  // Botão "Nova Reserva" no header abre a aba
  document
    .getElementById("btnNovaReserva")
    ?.addEventListener("click", () => mudarAba("nova"));
}

function mudarAba(aba) {
  document.querySelectorAll(".aba-btn").forEach((btn) => {
    btn.classList.toggle("ativa", btn.dataset.aba === aba);
  });
  document.querySelectorAll(".aba-conteudo").forEach((div) => {
    div.classList.toggle("ativo", div.id === `aba-${aba}`);
  });

  // Scroll suave ao topo
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Eventos — Lista ───────────────────────────
function configurarEventosLista() {
  let timeout;
  document.getElementById("campoBusca")?.addEventListener("input", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  document.getElementById("filtroStatus")?.addEventListener("change", (e) => {
    estado.filtroStatus = e.target.value;
    estado.paginaAtual = 1;
    renderizarTabela();
  });

  document
    .getElementById("btnFecharCancelar")
    ?.addEventListener("click", fecharModalCancelar);
  document
    .getElementById("btnNaoCancelar")
    ?.addEventListener("click", fecharModalCancelar);
  document.getElementById("modalCancelar")?.addEventListener("click", (e) => {
    if (e.target.id === "modalCancelar") fecharModalCancelar();
  });
  document
    .getElementById("btnConfirmarCancelar")
    ?.addEventListener("click", cancelarReserva);
}

// ── Eventos — Nova Reserva ────────────────────
function configurarEventosNovaReserva() {
  document
    .getElementById("btnBuscarViagens")
    ?.addEventListener("click", buscarViagens);
  document
    .getElementById("btnVoltarViagens")
    ?.addEventListener("click", voltarParaResultados);
  document.getElementById("btnNovaBusca")?.addEventListener("click", novaBusca);
  document
    .getElementById("btnAdicionarCarrinho")
    ?.addEventListener("click", adicionarAoCarrinho);
  document
    .getElementById("selectCliente")
    ?.addEventListener("change", atualizarBotaoCarrinho);
}

// ══════════════════════════════════════════════
// ABA 1 — LISTA DE RESERVAS
// ══════════════════════════════════════════════

async function carregarReservas() {
  try {
    const resp = await Api.get("/reservas");
    if (resp.sucesso) {
      estado.reservas = resp.dados;
      atualizarCards();
      renderizarTabela();
    } else {
      Toast.erro("Erro ao carregar reservas");
    }
  } catch (erro) {
    console.error("Erro ao carregar reservas:", erro);
    Toast.erro("Erro de conexão");
  }
}

function atualizarCards() {
  const statTotal = document.getElementById("statTotal");
  const statPendentes = document.getElementById("statPendentes");
  const statConfirmadas = document.getElementById("statConfirmadas");
  const statCanceladas = document.getElementById("statCanceladas");

  if (statTotal) statTotal.textContent = estado.reservas.length;
  if (statPendentes)
    statPendentes.textContent = estado.reservas.filter(
      (r) => r.status === "pendente",
    ).length;
  if (statConfirmadas)
    statConfirmadas.textContent = estado.reservas.filter(
      (r) => r.status === "confirmada",
    ).length;
  if (statCanceladas)
    statCanceladas.textContent = estado.reservas.filter(
      (r) => r.status === "cancelada",
    ).length;
}

function renderizarTabela() {
  const tbody = document.getElementById("tabelaReservas");
  if (!tbody) return;

  let filtrados = estado.reservas.filter((r) => {
    const buscaOk =
      !estado.busca ||
      r.cliente_nome.toLowerCase().includes(estado.busca.toLowerCase()) ||
      r.origem?.toLowerCase().includes(estado.busca.toLowerCase()) ||
      r.destino?.toLowerCase().includes(estado.busca.toLowerCase());
    const statusOk = !estado.filtroStatus || r.status === estado.filtroStatus;
    return buscaOk && statusOk;
  });

  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, inicio + estado.itensPorPagina);

  const infoPaginacao = document.getElementById("infoPaginacao");
  if (infoPaginacao)
    infoPaginacao.textContent = `Mostrando ${pagina.length} de ${total} reserva(s)`;
  renderizarPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="9">
            <div class="estado-vazio">
                <i class="fa-solid fa-ticket-slash"></i>
                <p>Nenhuma reserva encontrada</p>
                <br>
                <button class="btn btn-primario btn-sm" onclick="mudarAba('nova')">
                    <i class="fa-solid fa-plus"></i> Criar reserva
                </button>
            </div></td></tr>`;
    return;
  }

  const statusConfig = {
    pendente: { classe: "badge-aviso", label: "Pendente", icone: "fa-clock" },
    confirmada: {
      classe: "badge-sucesso",
      label: "Confirmada",
      icone: "fa-circle-check",
    },
    cancelada: { classe: "badge-perigo", label: "Cancelada", icone: "fa-ban" },
  };

  tbody.innerHTML = pagina
    .map((r, i) => {
      const s = statusConfig[r.status] || statusConfig.pendente;
      return `
        <tr>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${inicio + i + 1}
            </td>
            <td>
                <div style="display:flex;align-items:center;gap:8px">
                    <div class="avatar" style="width:30px;height:30px;font-size:11px;flex-shrink:0">
                        ${r.cliente_nome.charAt(0).toUpperCase()}
                    </div>
                    <div>
                        <strong>${escaparHTML(r.cliente_nome)}</strong>
                        <div style="font-size:var(--tamanho-xs);color:var(--cor-texto-claro)">
                            ${escaparHTML(r.cliente_documento || "")}
                        </div>
                    </div>
                </div>
            </td>
            <td>
                <strong>${escaparHTML(r.origem)}</strong>
                <i class="fa-solid fa-arrow-right" style="margin:0 4px;color:var(--cor-texto-claro);font-size:10px"></i>
                <strong>${escaparHTML(r.destino)}</strong>
            </td>
            <td>${formatarData(r.data_viagem)}</td>
            <td>
                <span class="badge badge-info">
                    <i class="fa-solid fa-chair"></i>
                    ${r.lugar_numero}
                </span>
            </td>
            <td><strong>${formatarMoeda(r.preco)}</strong></td>
            <td>
                <span class="badge ${s.classe}">
                    <i class="fa-solid ${s.icone}"></i>
                    ${s.label}
                </span>
            </td>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${formatarDataHora(r.data_reserva)}
            </td>
            <td>
                <div class="acoes">
                    ${
                      r.status === "pendente" || r.status === "confirmada"
                        ? `
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalCancelar(${r.id},'${escaparHTML(r.cliente_nome)}')"
                            title="Cancelar reserva">
                        <i class="fa-solid fa-ban"></i>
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
  if (!div) return;

  if (tp <= 1) {
    div.innerHTML = "";
    return;
  }

  let h = `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})" ${estado.paginaAtual === 1 ? "disabled" : ""}>
        <i class="fa-solid fa-chevron-left"></i></button>`;

  for (let i = 1; i <= tp; i++) {
    if (i === 1 || i === tp || Math.abs(i - estado.paginaAtual) <= 1)
      h += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}" onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      h += `<button class="paginacao-btn" disabled>...</button>`;
  }

  h += `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})" ${estado.paginaAtual === tp ? "disabled" : ""}>
        <i class="fa-solid fa-chevron-right"></i></button>`;

  div.innerHTML = h;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.reservas.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

// ── Modal Cancelar Reserva ────────────────────
function abrirModalCancelar(id, nome) {
  estado.idCancelar = id;
  const nomeClienteCancelar = document.getElementById("nomeClienteCancelar");
  if (nomeClienteCancelar) nomeClienteCancelar.textContent = nome;
  document.getElementById("modalCancelar")?.classList.add("aberto");
}

function fecharModalCancelar() {
  estado.idCancelar = null;
  document.getElementById("modalCancelar")?.classList.remove("aberto");
}

async function cancelarReserva() {
  if (!estado.idCancelar) return;

  const btn = document.getElementById("btnConfirmarCancelar");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Cancelando...';
  }

  try {
    const resp = await Api.put(`/reservas/${estado.idCancelar}/cancelar`);
    if (resp.sucesso) {
      Toast.sucesso("Reserva cancelada com sucesso");
      fecharModalCancelar();
      await carregarReservas();
    } else {
      Toast.erro(resp.mensagem || "Erro ao cancelar");
    }
  } catch (erro) {
    console.error("Erro ao cancelar reserva:", erro);
    Toast.erro("Erro de conexão");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-ban"></i> Cancelar Reserva';
    }
  }
}

// ══════════════════════════════════════════════
// ABA 2 — NOVA RESERVA
// ══════════════════════════════════════════════

async function carregarClientes() {
  try {
    const resp = await Api.get("/clientes");
    if (resp.sucesso) {
      estado.clientes = resp.dados.filter((c) => c.ativo);
      const select = document.getElementById("selectCliente");
      if (!select) return;

      while (select.options.length > 1) select.remove(1);
      estado.clientes.forEach((c) => {
        const opt = document.createElement("option");
        opt.value = c.id;
        opt.textContent = `${c.nome} — ${c.documento}`;
        select.appendChild(opt);
      });
    }
  } catch (erro) {
    console.error("Erro ao carregar clientes:", erro);
    Toast.erro("Erro ao carregar clientes");
  }
}

async function buscarViagens() {
  const origem = document.getElementById("filtroOrigem")?.value.trim();
  const destino = document.getElementById("filtroDestino")?.value.trim();
  const data = document.getElementById("filtroData")?.value;

  const btn = document.getElementById("btnBuscarViagens");
  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Buscando...';
  }

  try {
    // Construção robusta de query strings via URLSearchParams
    const params = new URLSearchParams();
    if (data) {
      params.append("data_inicio", data);
      params.append("data_fim", data);
    }

    const endpoint = `/reservas?${params.toString()}`; // Alinhado com o teu controller de listagem
    const resp = await Api.get(endpoint);

    if (!resp.sucesso) {
      Toast.erro("Erro ao buscar viagens");
      return;
    }

    let viagens = resp.dados;

    if (origem)
      viagens = viagens.filter((v) =>
        v.origem?.toLowerCase().includes(origem.toLowerCase()),
      );
    if (destino)
      viagens = viagens.filter((v) =>
        v.destino?.toLowerCase().includes(destino.toLowerCase()),
      );

    renderizarViagens(viagens);

    const painelBusca = document.getElementById("painelBusca");
    const resultadoViagens = document.getElementById("resultadoViagens");
    if (painelBusca) painelBusca.style.display = "none";
    if (resultadoViagens) resultadoViagens.style.display = "block";
  } catch (erro) {
    console.error("Erro ao buscar viagens:", erro);
    Toast.erro("Erro de conexão");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML =
        '<i class="fa-solid fa-magnifying-glass"></i> Buscar Viagens';
    }
  }
}

function novaBusca() {
  const resultadoViagens = document.getElementById("resultadoViagens");
  const painelBusca = document.getElementById("painelBusca");
  const painelLugares = document.getElementById("painelLugares");

  if (resultadoViagens) resultadoViagens.style.display = "none";
  if (painelBusca) painelBusca.style.display = "block";
  if (painelLugares) painelLugares.style.display = "none";
}

function renderizarViagens(viagens) {
  const tbody = document.getElementById("listaViagens");
  if (!tbody) return;

  if (!viagens.length) {
    tbody.innerHTML = `<tr><td colspan="7">
            <div class="estado-vazio">
                <i class="fa-solid fa-calendar-xmark"></i>
                <p>Nenhuma viagem encontrada para este período</p>
            </div></td></tr>`;
    return;
  }

  tbody.innerHTML = viagens
    .map(
      (v) => `
        <tr>
            <td>
                <strong>${escaparHTML(v.origem)}</strong>
                <i class="fa-solid fa-arrow-right" style="margin:0 6px;color:var(--cor-texto-claro);font-size:10px"></i>
                <strong>${escaparHTML(v.destino)}</strong>
            </td>
            <td>${formatarData(v.data_viagem)}</td>
            <td>${v.hora_partida ? v.hora_partida.substring(0, 5) : "--:--"}</td>
            <td>
                ${escaparHTML(v.modelo || "N/A")}
                <small style="color:var(--cor-texto-claro)">(${escaparHTML(v.placa || "---")})</small>
            </td>
            <td>
                <span class="badge ${parseInt(v.lugares_disponiveis || 0) > 0 ? "badge-sucesso" : "badge-perigo"}">
                    ${v.lugares_disponiveis || 0} livres
                </span>
            </td>
            <td><strong>${formatarMoeda(v.preco)}</strong></td>
            <td>
                <button class="btn btn-primario btn-sm" onclick="selecionarViagem(${v.id})" ${parseInt(v.lugares_disponiveis || 0) === 0 ? "disabled" : ""}>
                    <i class="fa-solid fa-chair"></i> Selecionar
                </button>
            </td>
        </tr>`,
    )
    .join("");
}

async function selecionarViagem(viagem_id) {
  try {
    const [respViagem, respLugares] = await Promise.all([
      Api.get(`/reservas/${viagem_id}`), // Alinhado com router.get("/:id") do teu backend
      Api.get(`/reservas/viagem/${viagem_id}/lugares`),
    ]);

    if (!respViagem.sucesso) {
      Toast.erro("Erro ao carregar viagem");
      return;
    }

    estado.viagemSelecionada = respViagem.dados;
    estado.lugares = respLugares.dados;
    estado.lugaresSelecionados = [];

    renderizarInfoViagem(respViagem.dados);
    renderizarMapaLugares(respLugares.dados);

    const resultadoViagens = document.getElementById("resultadoViagens");
    const painelLugares = document.getElementById("painelLugares");
    const precoPorLugar = document.getElementById("precoPorLugar");

    if (resultadoViagens) resultadoViagens.style.display = "none";
    if (painelLugares) painelLugares.style.display = "block";
    if (precoPorLugar)
      precoPorLugar.textContent = formatarMoeda(respViagem.dados.preco);

    atualizarResumo();
  } catch (erro) {
    console.error("Erro ao selecionar viagem:", erro);
    Toast.erro("Erro ao carregar lugares");
  }
}

function renderizarInfoViagem(v) {
  const infoViagemSelecionada = document.getElementById(
    "infoViagemSelecionada",
  );
  if (!infoViagemSelecionada) return;

  infoViagemSelecionada.innerHTML = `
        <div style="display:flex;flex-wrap:wrap;gap:var(--espaco-md)">
            <div>
                <small style="color:var(--cor-texto-claro);font-size:11px;font-weight:600;text-transform:uppercase">Rota</small>
                <div><strong>${escaparHTML(v.origem)} → ${escaparHTML(v.destino)}</strong></div>
            </div>
            <div>
                <small style="color:var(--cor-texto-claro);font-size:11px;font-weight:600;text-transform:uppercase">Data</small>
                <div><strong>${formatarData(v.data_viagem)}</strong></div>
            </div>
            <div>
                <small style="color:var(--cor-texto-claro);font-size:11px;font-weight:600;text-transform:uppercase">Hora</small>
                <div><strong>${v.hora_partida ? v.hora_partida.substring(0, 5) : "--:--"}</strong></div>
            </div>
            <div>
                <small style="color:var(--cor-texto-claro);font-size:11px;font-weight:600;text-transform:uppercase">Veículo</small>
                <div><strong>${escaparHTML(v.modelo || "N/A")}</strong></div>
            </div>
            <div>
                <small style="color:var(--cor-texto-claro);font-size:11px;font-weight:600;text-transform:uppercase">Preço/Lugar</small>
                <div><strong style="color:var(--cor-primaria)">${formatarMoeda(v.preco)}</strong></div>
            </div>
        </div>`;
}

function renderizarMapaLugares(lugares) {
  const grid = document.getElementById("mapaLugares");
  if (!grid) return;
  grid.innerHTML = "";

  lugares.forEach((l) => {
    const btn = document.createElement("button");
    const ocupado = !l.disponivel || l.reserva_id;

    btn.className = `lugar-btn ${ocupado ? "ocupado" : "disponivel"}`;
    btn.innerHTML = `<i class="fa-solid fa-chair"></i><span>${l.numero}</span>`;
    btn.title = ocupado
      ? `Lugar ${l.numero} — ${l.cliente_nome || "Ocupado"}`
      : `Lugar ${l.numero} — Disponível`;

    if (!ocupado) {
      btn.addEventListener("click", () => toggleLugar(l, btn));
    }

    grid.appendChild(btn);
  });
}

function toggleLugar(lugar, btn) {
  const index = estado.lugaresSelecionados.findIndex((l) => l.id === lugar.id);

  if (index === -1) {
    estado.lugaresSelecionados.push({
      id: lugar.id,
      numero: lugar.numero,
    });
    btn.classList.replace("disponivel", "selecionado");
  } else {
    estado.lugaresSelecionados.splice(index, 1);
    btn.classList.replace("selecionado", "disponivel");
  }

  atualizarResumo();
  atualizarBotaoCarrinho();
}

function atualizarResumo() {
  const qtd = estado.lugaresSelecionados.length;
  const preco = parseFloat(estado.viagemSelecionada?.preco || 0);
  const total = qtd * preco;

  const qtdLugares = document.getElementById("qtdLugares");
  const totalReserva = document.getElementById("totalReserva");
  const container = document.getElementById("lugaresSelecionados");

  if (qtdLugares) qtdLugares.textContent = qtd;
  if (totalReserva) totalReserva.textContent = formatarMoeda(total);
  if (!container) return;

  if (!qtd) {
    container.innerHTML = `
            <p style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                Clique nos lugares disponíveis no mapa
            </p>`;
    return;
  }

  container.innerHTML = estado.lugaresSelecionados
    .sort((a, b) => a.numero - b.numero)
    .map(
      (l) => `
            <span class="tag-lugar">
                <i class="fa-solid fa-chair"></i> ${l.numero}
                <button onclick="desselecionarLugar(${l.id})">
                    <i class="fa-solid fa-xmark"></i>
                </button>
            </span>`,
    )
    .join("");
}

function desselecionarLugar(id) {
  const index = estado.lugaresSelecionados.findIndex((l) => l.id === id);
  if (index === -1) return;

  estado.lugaresSelecionados.splice(index, 1);

  const lugar = estado.lugares.find((l) => l.id === id);
  if (lugar) {
    document.querySelectorAll(".lugar-btn").forEach((btn) => {
      if (btn.querySelector("span")?.textContent == lugar.numero) {
        btn.classList.replace("selecionado", "disponivel");
      }
    });
  }

  atualizarResumo();
  atualizarBotaoCarrinho();
}

function atualizarBotaoCarrinho() {
  const cliente = document.getElementById("selectCliente")?.value;
  const temLugares = estado.lugaresSelecionados.length > 0;
  const btn = document.getElementById("btnAdicionarCarrinho");
  if (btn) btn.disabled = !cliente || !temLugares;
}

function voltarParaResultados() {
  estado.viagemSelecionada = null;
  estado.lugaresSelecionados = [];

  const painelLugares = document.getElementById("painelLugares");
  const resultadoViagens = document.getElementById("resultadoViagens");

  if (painelLugares) painelLugares.style.display = "none";
  if (resultadoViagens) resultadoViagens.style.display = "block";
}

function adicionarAoCarrinho() {
  const cliente_id = document.getElementById("selectCliente")?.value;
  const cliente = estado.clientes.find((c) => c.id == cliente_id);
  const viagem = estado.viagemSelecionada;

  if (!cliente || !estado.lugaresSelecionados.length || !viagem) return;

  const carrinho = JSON.parse(localStorage.getItem("carrinho") || "[]");

  const itensNovos = estado.lugaresSelecionados
    .filter((l) => !carrinho.find((c) => c.lugar_id === l.id))
    .map((l) => ({
      lugar_id: l.id,
      lugar_numero: l.numero,
      cliente_id: parseInt(cliente_id),
      cliente_nome: cliente.nome,
      viagem_id: viagem.id,
      origem: viagem.origem,
      destino: viagem.destino,
      data_viagem: viagem.data_viagem,
      hora_partida: viagem.hora_partida,
      preco: parseFloat(viagem.preco),
      veiculo_modelo: viagem.modelo,
    }));

  if (!itensNovos.length) {
    Toast.aviso("Estes lugares já estão no carrinho");
    return;
  }

  carrinho.push(...itensNovos);
  localStorage.setItem("carrinho", JSON.stringify(carrinho));

  Toast.sucesso(`${itensNovos.length} lugar(es) adicionado(s) ao carrinho!`);

  estado.lugaresSelecionados = [];
  atualizarResumo();
  atualizarBotaoCarrinho();
  atualizarBadges();

  setTimeout(() => {
    if (confirm("Deseja finalizar a compra agora?")) {
      window.location.href = "carrinho.html";
    }
  }, 500);
}

function irParaCarrinho() {
  window.location.href = "carrinho.html";
}

function atualizarBadges() {
  const carrinho = JSON.parse(localStorage.getItem("carrinho") || "[]");
  const badge1 = document.getElementById("badgeCarrinho");
  const badge2 = document.getElementById("badgeCarrinhoBtn");
  if (badge1) badge1.textContent = carrinho.length;
  if (badge2) badge2.textContent = carrinho.length;
}

// ── Formatadores ───────────────────────────────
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
    timeZone: "UTC", // Evita que fusos horários alterem o dia da viagem
  });
}

function formatarDataHora(d) {
  if (!d) return "--";
  return new Date(d).toLocaleString("pt-AO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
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
