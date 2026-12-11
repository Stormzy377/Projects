Auth.exigirLogin();

const estado = {
  faturas: [],
  paginaAtual: 1,
  itensPorPagina: 10,
  busca: "",
  faturaAtual: null,
};

document.addEventListener("DOMContentLoaded", () => {
  carregarUsuario();
  configurarSidebar();
  configurarEventos();
  carregarFaturas();

  // Badge carrinho
  const c = JSON.parse(localStorage.getItem("carrinho") || "[]");
  const b = document.getElementById("badgeCarrinho");
  if (b) b.textContent = c.length;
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
  document.getElementById("btnFiltrar").addEventListener("click", () => {
    estado.paginaAtual = 1;
    carregarFaturas();
  });

  let timeout;
  document.getElementById("campoBusca").addEventListener("input", (e) => {
    clearTimeout(timeout);
    timeout = setTimeout(() => {
      estado.busca = e.target.value.trim();
      estado.paginaAtual = 1;
      renderizarTabela();
    }, 300);
  });

  document
    .getElementById("btnFecharModalFatura")
    .addEventListener("click", fecharModal);
  document
    .getElementById("btnFecharFatura")
    .addEventListener("click", fecharModal);
  document.getElementById("modalFatura").addEventListener("click", (e) => {
    if (e.target.id === "modalFatura") fecharModal();
  });

  document.getElementById("btnGerarPdf").addEventListener("click", gerarPdf);
}

async function carregarFaturas() {
  const inicio = document.getElementById("filtroDataInicio").value;
  const fim = document.getElementById("filtroDataFim").value;

  let endpoint = "/faturas?";
  if (inicio) endpoint += `data_inicio=${inicio}&`;
  if (fim) endpoint += `data_fim=${fim}&`;

  try {
    const resp = await Api.get(endpoint);
    if (resp.sucesso) {
      estado.faturas = resp.dados;
      renderizarTabela();
    } else {
      Toast.erro("Erro ao carregar faturas");
    }
  } catch {
    Toast.erro("Erro de conexão");
  }
}

function renderizarTabela() {
  const tbody = document.getElementById("tabelaFaturas");
  const usuario = Auth.getUsuario();

  let filtradas = estado.faturas.filter(
    (f) =>
      !estado.busca ||
      f.cliente_nome.toLowerCase().includes(estado.busca.toLowerCase()),
  );

  const total = filtradas.length;
  const inicio = (estado.paginaAtual - 1) * estado.itensPorPagina;
  const pagina = filtradas.slice(inicio, inicio + estado.itensPorPagina);

  document.getElementById("infoPaginacao").textContent =
    `Mostrando ${pagina.length} de ${total} fatura(s)`;
  renderizarPaginacao(total);

  if (!pagina.length) {
    tbody.innerHTML = `<tr><td colspan="8">
            <div class="estado-vazio">
                <i class="fa-solid fa-file-circle-xmark"></i>
                <p>Nenhuma fatura encontrada</p>
            </div></td></tr>`;
    return;
  }

  tbody.innerHTML = pagina
    .map(
      (f) => `
        <tr>
            <td>
                <strong style="color:var(--cor-primaria)">
                    #${String(f.id).padStart(6, "0")}
                </strong>
            </td>
            <td>
                <div style="display:flex;align-items:center;gap:8px">
                    <div class="avatar" style="width:28px;height:28px;font-size:11px;flex-shrink:0">
                        ${f.cliente_nome.charAt(0).toUpperCase()}
                    </div>
                    ${escaparHTML(f.cliente_nome)}
                </div>
            </td>
            <td>
                <span class="badge badge-info">
                    <i class="fa-solid fa-ticket"></i>
                    ${f.total_bilhetes} bilhete(s)
                </span>
            </td>
            <td><strong>${formatarMoeda(f.total)}</strong></td>
            <td>
                <span class="badge ${
                  f.status === "emitida" ? "badge-sucesso" : "badge-perigo"
                }">
                    ${f.status === "emitida" ? "Emitida" : "Cancelada"}
                </span>
            </td>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${formatarDataHora(f.emitida_em)}
            </td>
            <td style="font-size:var(--tamanho-sm)">${escaparHTML(f.operador_nome)}</td>
            <td>
                <div class="acoes">
                    <button class="btn btn-secundario btn-sm"
                            onclick="verDetalhes(${f.id})" title="Ver detalhes">
                        <i class="fa-solid fa-eye"></i>
                    </button>
                    <button class="btn btn-primario btn-sm"
                            onclick="gerarPdfDireto(${f.id})" title="Gerar PDF">
                        <i class="fa-solid fa-file-pdf"></i>
                    </button>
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

  let html = `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual - 1})"
        ${estado.paginaAtual === 1 ? "disabled" : ""}><i class="fa-solid fa-chevron-left"></i></button>`;
  for (let i = 1; i <= totalPaginas; i++) {
    if (i === 1 || i === totalPaginas || Math.abs(i - estado.paginaAtual) <= 1)
      html += `<button class="paginacao-btn ${i === estado.paginaAtual ? "ativo" : ""}"
                onclick="mudarPagina(${i})">${i}</button>`;
    else if (Math.abs(i - estado.paginaAtual) === 2)
      html += `<button class="paginacao-btn" disabled>...</button>`;
  }
  html += `<button class="paginacao-btn" onclick="mudarPagina(${estado.paginaAtual + 1})"
        ${estado.paginaAtual === totalPaginas ? "disabled" : ""}><i class="fa-solid fa-chevron-right"></i></button>`;
  container.innerHTML = html;
}

function mudarPagina(p) {
  const max = Math.ceil(estado.faturas.length / estado.itensPorPagina);
  if (p < 1 || p > max) return;
  estado.paginaAtual = p;
  renderizarTabela();
}

async function verDetalhes(id) {
  estado.faturaAtual = id;
  document.getElementById("modalFaturaTitulo").textContent =
    `Fatura #${String(id).padStart(6, "0")}`;
  document.getElementById("modalFaturaConteudo").innerHTML =
    '<div class="loading"><div class="spinner"></div></div>';
  document.getElementById("modalFatura").classList.add("aberto");

  try {
    const resp = await Api.get(`/faturas/${id}`);
    if (!resp.sucesso) {
      Toast.erro("Erro ao carregar fatura");
      return;
    }

    const { dados } = resp;
    const bilhetes = dados.bilhetes || [];

    document.getElementById("modalFaturaConteudo").innerHTML = `
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:var(--espaco-md);
                        margin-bottom:var(--espaco-lg)">
                <div>
                    <p style="font-size:var(--tamanho-xs);color:var(--cor-texto-claro);
                               font-weight:600;text-transform:uppercase">Cliente</p>
                    <p style="font-weight:600;font-size:var(--tamanho-md)">${escaparHTML(dados.cliente_nome)}</p>
                    <p style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">${escaparHTML(dados.cliente_documento)}</p>
                </div>
                <div>
                    <p style="font-size:var(--tamanho-xs);color:var(--cor-texto-claro);
                               font-weight:600;text-transform:uppercase">Total</p>
                    <p style="font-weight:700;font-size:var(--tamanho-xl);
                               color:var(--cor-primaria)">${formatarMoeda(dados.total)}</p>
                    <span class="badge ${
                      dados.status === "emitida"
                        ? "badge-sucesso"
                        : "badge-perigo"
                    }">
                        ${dados.status}
                    </span>
                </div>
            </div>

            <h4 style="font-size:var(--tamanho-sm);font-weight:600;text-transform:uppercase;
                        color:var(--cor-texto-claro);margin-bottom:var(--espaco-sm)">
                Bilhetes (${bilhetes.length})
            </h4>

            ${bilhetes
              .map(
                (b) => `
                <div class="bilhete-card">
                    <div style="display:flex;justify-content:space-between;
                                align-items:flex-start;flex-wrap:wrap;gap:8px">
                        <div>
                            <div style="display:flex;align-items:center;gap:8px;
                                        margin-bottom:6px">
                                <span class="bilhete-codigo">${b.codigo}</span>
                                <span class="badge badge-info">Lugar ${b.lugar_numero}</span>
                            </div>
                            <strong>${b.origem} → ${b.destino}</strong>
                            <div style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                                ${formatarData(b.data_viagem)} às ${b.hora_partida?.substring(0, 5)}
                                &nbsp;·&nbsp; ${b.veiculo_modelo}
                            </div>
                        </div>
                        <strong style="color:var(--cor-primaria)">${formatarMoeda(b.preco)}</strong>
                    </div>
                </div>`,
              )
              .join("")}`;
  } catch {
    Toast.erro("Erro ao carregar detalhes");
  }
}

function fecharModal() {
  document.getElementById("modalFatura").classList.remove("aberto");
  estado.faturaAtual = null;
}

async function gerarPdf() {
  if (!estado.faturaAtual) return;
  await gerarPdfDireto(estado.faturaAtual);
}

async function gerarPdfDireto(id) {
  const btn =
    id === estado.faturaAtual ? document.getElementById("btnGerarPdf") : null;

  if (btn) {
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando...';
  }

  try {
    const resp = await Api.get(`/faturas/${id}/pdf`);

    if (resp.sucesso) {
      Toast.sucesso("PDF gerado com sucesso!");
      // Abrir PDF numa nova aba
      window.open(resp.dados.url, "_blank");
    } else {
      Toast.erro(resp.mensagem || "Erro ao gerar PDF");
    }
  } catch {
    Toast.erro("Erro ao gerar PDF");
  } finally {
    if (btn) {
      btn.disabled = false;
      btn.innerHTML = '<i class="fa-solid fa-file-pdf"></i> Gerar PDF';
    }
  }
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