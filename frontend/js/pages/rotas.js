Auth.exigirLogin();

const estado = {
  rotas: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  idExcluir: null,
};

document.addEventListener("DOMContentLoaded", () => {
  inicializar();
  configurarSidebar();
  configurarEventos();
  carregarRotas();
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
    .getElementById("btnNovaRota")
    .addEventListener("click", () => abrirModal());
  document
    .getElementById("btnFecharModal")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnCancelarModal")
    .addEventListener("click", fecharModal);
  document.getElementById("modalRota").addEventListener("click", (e) => {
    if (e.target.id === "modalRota") fecharModal();
  });
  document.getElementById("formRota").addEventListener("submit", salvarRota);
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
    .addEventListener("click", excluirRota);

  let t;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(t);
    t = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });
}

async function carregarRotas() {
  try {
    const resp = await Api.get("/rotas");
    if (resp.sucesso) {
      estado.rotas = resp.dados;
      atualizarCards();
      renderizarTabela();
    } else Toast.erro("Erro ao carregar rotas");
  } catch {
    Toast.erro("Erro de conexão");
  }
}

function atualizarCards() {
  const ativas = estado.rotas.filter((r) => r.ativo);
  const kmTotal = estado.rotas.reduce(
    (s, r) => s + parseFloat(r.distancia_km || 0),
    0,
  );
  document.getElementById("statTotal").textContent = estado.rotas.length;
  document.getElementById("statAtivas").textContent = ativas.length;
  document.getElementById("statKm").textContent = kmTotal.toFixed(0) + " km";
}

function renderizarTabela() {
  const tbody = document.getElementById("tabelaRotas");
  const usuario = Auth.getUsuario();

  let filtrados = estado.rotas.filter(
    (r) =>
      !estado.busca ||
      r.origem.toLowerCase().includes(estado.busca.toLowerCase()) ||
      r.destino.toLowerCase().includes(estado.busca.toLowerCase()),
  );

  const total = filtrados.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtrados.slice(inicio, inicio + estado.itensPorPagina);

  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} rota(s)`;
  renderizarPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="7"><div class="estado-vazio">
            <i class="fa-solid fa-route"></i>
            <p>Nenhuma rota encontrada</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = pagina
    .map(
      (r, i) => `
        <tr>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">${inicio + i + 1}</td>
            <td>
                <div style="display:flex;align-items:center;gap:8px">
                    <div class="stat-icone azul"
                         style="width:32px;height:32px;font-size:14px;border-radius:var(--raio-sm)">
                        <i class="fa-solid fa-location-dot"></i>
                    </div>
                    <strong>${escaparHTML(r.origem)}</strong>
                </div>
            </td>
            <td>
                <div style="display:flex;align-items:center;gap:8px">
                    <div class="stat-icone roxo"
                         style="width:32px;height:32px;font-size:14px;border-radius:var(--raio-sm)">
                        <i class="fa-solid fa-flag-checkered"></i>
                    </div>
                    <strong>${escaparHTML(r.destino)}</strong>
                </div>
            </td>
            <td>
                ${
                  r.distancia_km
                    ? `<span style="display:flex;align-items:center;gap:4px">
                           <i class="fa-solid fa-road"
                              style="color:var(--cor-texto-claro);font-size:12px"></i>
                           ${parseFloat(r.distancia_km).toFixed(0)} km
                       </span>`
                    : '<span style="color:var(--cor-texto-claro)">--</span>'
                }
            </td>
            <td>
                ${
                  r.duracao_min
                    ? `<span style="display:flex;align-items:center;gap:4px">
                           <i class="fa-solid fa-clock"
                              style="color:var(--cor-texto-claro);font-size:12px"></i>
                           ${formatarDuracao(r.duracao_min)}
                       </span>`
                    : '<span style="color:var(--cor-texto-claro)">--</span>'
                }
            </td>
            <td>
                <span class="badge ${r.ativo ? "badge-sucesso" : "badge-perigo"}">
                    <i class="fa-solid ${r.ativo ? "fa-circle-check" : "fa-circle-xmark"}"></i>
                    ${r.ativo ? "Activa" : "Inactiva"}
                </span>
            </td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm"
                            onclick="abrirModalEditar(${r.id})" title="Editar">
                        <i class="fa-solid fa-pen"></i>
                    </button>
                    ${
                      usuario?.perfil === "admin"
                        ? `
                    <button class="btn btn-perigo btn-sm"
                            onclick="confirmarExclusao(${r.id},'${escaparHTML(r.origem)} → ${escaparHTML(r.destino)}')"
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
  const tp = Math.ceil(total / estado.itensPorPagina);
  const div = document.getElementById("botoesPaginacao");
  if (tp <= 1) {
    div.innerHTML = "";
    return;
  }
  let h = `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})" ${estado.paginaAtual === 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>`;
  for (let i = 1; i <= tp; i++) {
    if (i === 1 || i === tp || Math.abs(i - estado.paginaAtual) <= 1)
      h += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}" onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      h += `<button class="paginacao-btn" disabled>...</button>`;
  }
  h += `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})" ${estado.paginaAtual === tp ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>`;
  div.innerHTML = h;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.rotas.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
  window.scrollTo({ top: 0, behavior: "smooth" });
}

function abrirModal(rota = null) {
  document.getElementById("formRota").reset();
  document.getElementById("rotaId").value = "";
  ["Origem", "Destino"].forEach((c) => {
    const el = document.getElementById(`erro${c}`);
    const input = document.getElementById(c.toLowerCase());
    if (el) el.textContent = "";
    if (input) input.classList.remove("erro");
  });

  if (rota) {
    document.getElementById("modalTitulo").textContent = "Editar Rota";
    document.getElementById("rotaId").value = rota.id;
    document.getElementById("origem").value = rota.origem;
    document.getElementById("destino").value = rota.destino;
    document.getElementById("distancia_km").value = rota.distancia_km || "";
    document.getElementById("duracao_min").value = rota.duracao_min || "";
    document.getElementById("ativo").value = String(rota.ativo);
    document.getElementById("grupoAtivo").style.display = "block";
  } else {
    document.getElementById("modalTitulo").textContent = "Nova Rota";
    document.getElementById("grupoAtivo").style.display = "none";
  }
  document.getElementById("modalRota").classList.add("aberto");
  document.getElementById("origem").focus();
}

function abrirModalEditar(id) {
  const r = estado.rotas.find((r) => r.id === id);
  if (r) abrirModal(r);
}

function fecharModal() {
  document.getElementById("modalRota").classList.remove("aberto");
}

function confirmarExclusao(id, nome) {
  estado.idExcluir = id;
  document.getElementById("nomeRotaExcluir").textContent = nome;
  document.getElementById("modalConfirmar").classList.add("aberto");
}

function fecharModalConfirmar() {
  estado.idExcluir = null;
  document.getElementById("modalConfirmar").classList.remove("aberto");
}

async function salvarRota(e) {
  e.preventDefault();
  const id = document.getElementById("rotaId").value;
  const origem = document.getElementById("origem").value.trim();
  const destino = document.getElementById("destino").value.trim();
  const distancia_km = document.getElementById("distancia_km").value || null;
  const duracao_min = document.getElementById("duracao_min").value || null;
  const ativo = document.getElementById("ativo").value === "true";

  let valido = true;
  if (!origem) {
    mostrarErro("Origem", "Origem é obrigatória");
    valido = false;
  }
  if (!destino) {
    mostrarErro("Destino", "Destino é obrigatório");
    valido = false;
  }
  if (!valido) return;

  const btn = document.getElementById("btnSalvar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Salvando...';

  try {
    const dados = { origem, destino, distancia_km, duracao_min, ativo };
    const resp = id
      ? await Api.put(`/rotas/${id}`, dados)
      : await Api.post("/rotas", dados);

    if (resp.sucesso) {
      Toast.sucesso(resp.mensagem);
      fecharModal();
      await carregarRotas();
    } else Toast.erro(resp.mensagem);
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-floppy-disk"></i> Salvar';
  }
}

async function excluirRota() {
  if (!estado.idExcluir) return;
  const btn = document.getElementById("btnConfirmarExclusao");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Excluindo...';
  try {
    const resp = await Api.delete(`/rotas/${estado.idExcluir}`);
    if (resp.sucesso) {
      Toast.sucesso("Rota excluída com sucesso");
      fecharModalConfirmar();
      await carregarRotas();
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

function formatarDuracao(min) {
  if (!min) return "--";
  const h = Math.floor(min / 60);
  const m = min % 60;
  return h > 0 ? `${h}h${m > 0 ? ` ${m}min` : ""}` : `${m}min`;
}

function escaparHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
