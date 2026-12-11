Auth.exigirLogin();

// ── Gráficos instanciados ──────────────────────
let graficos = {};

// ── Dados carregados ───────────────────────────
let dadosCarregados = {
  vendas: null,
  rotas: null,
  ocupacao: null,
  clientes: null,
};

// ── Init ───────────────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  inicializar();
  configurarSidebar();
  configurarDatasIniciais();
  configurarEventos();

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

function configurarDatasIniciais() {
  const hoje = new Date();
  const inicio = new Date(hoje.getFullYear(), hoje.getMonth(), 1);
  document.getElementById("dataFim").value = hoje.toISOString().split("T")[0];
  document.getElementById("dataInicio").value = inicio
    .toISOString()
    .split("T")[0];
}

function configurarEventos() {
  document.getElementById("btnGerar").addEventListener("click", gerarRelatorio);

  document
    .getElementById("btnExportarCsv")
    .addEventListener("click", exportarCsv);

  document.querySelectorAll(".aba-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      const aba = btn.dataset.aba;
      document
        .querySelectorAll(".aba-btn")
        .forEach((b) => b.classList.toggle("ativa", b.dataset.aba === aba));
      document
        .querySelectorAll(".aba-conteudo")
        .forEach((d) => d.classList.toggle("ativo", d.id === `aba-${aba}`));

      // Carregar dados da aba se ainda não foram carregados
      carregarAba(aba);
    });
  });
}

// ── Gerar relatório ────────────────────────────
async function gerarRelatorio() {
  const inicio = document.getElementById("dataInicio").value;
  const fim = document.getElementById("dataFim").value;

  if (!inicio || !fim) {
    Toast.aviso("Selecione o período");
    return;
  }
  if (new Date(inicio) > new Date(fim)) {
    Toast.aviso("Data início não pode ser maior que data fim");
    return;
  }

  const btn = document.getElementById("btnGerar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Carregando...';

  try {
    // Carregar dados de vendas (resumo + por dia)
    const resp = await Api.get(
      `/relatorios/vendas?data_inicio=${inicio}&data_fim=${fim}`,
    );

    if (!resp.sucesso) {
      Toast.erro("Erro ao gerar relatório");
      return;
    }

    // Resetar dados carregados
    dadosCarregados = {
      vendas: resp.dados,
      rotas: null,
      ocupacao: null,
      clientes: null,
    };

    // Mostrar conteúdo
    document.getElementById("estadoInicial").style.display = "none";
    document.getElementById("conteudoRelatorio").style.display = "block";
    document.getElementById("btnExportarCsv").style.display = "inline-flex";

    // Preencher cards de resumo
    const r = resp.dados.resumo;
    document.getElementById("rReceita").textContent = formatarMoeda(
      r.receita_total || 0,
    );
    document.getElementById("rBilhetes").textContent = r.total_bilhetes || 0;
    document.getElementById("rFaturas").textContent = r.total_faturas || 0;
    document.getElementById("rTicket").textContent = formatarMoeda(
      r.ticket_medio || 0,
    );

    // Renderizar aba de vendas (ativa por padrão)
    renderizarVendas(resp.dados.por_dia);

    Toast.sucesso("Relatório gerado com sucesso!");
  } catch {
    Toast.erro("Erro de conexão");
  } finally {
    btn.disabled = false;
    btn.innerHTML = '<i class="fa-solid fa-chart-bar"></i> Gerar Relatório';
  }
}

// ── Carregar aba específica ────────────────────
async function carregarAba(aba) {
  const inicio = document.getElementById("dataInicio").value;
  const fim = document.getElementById("dataFim").value;

  if (aba === "vendas" && dadosCarregados.vendas) {
    renderizarVendas(dadosCarregados.vendas.por_dia);
    return;
  }

  if (aba === "rotas" && !dadosCarregados.rotas) {
    const resp = await Api.get(
      `/relatorios/rotas?data_inicio=${inicio}&data_fim=${fim}`,
    );
    if (resp.sucesso) {
      dadosCarregados.rotas = resp.dados;
      renderizarRotas(resp.dados);
    }
    return;
  }

  if (aba === "rotas" && dadosCarregados.rotas) {
    renderizarRotas(dadosCarregados.rotas);
    return;
  }

  if (aba === "ocupacao" && !dadosCarregados.ocupacao) {
    const resp = await Api.get(
      `/relatorios/ocupacao?data_inicio=${inicio}&data_fim=${fim}`,
    );
    if (resp.sucesso) {
      dadosCarregados.ocupacao = resp.dados;
      renderizarOcupacao(resp.dados);
    }
    return;
  }

  if (aba === "ocupacao" && dadosCarregados.ocupacao) {
    renderizarOcupacao(dadosCarregados.ocupacao);
    return;
  }

  if (aba === "clientes" && !dadosCarregados.clientes) {
    const resp = await Api.get(
      `/relatorios/clientes?data_inicio=${inicio}&data_fim=${fim}`,
    );
    if (resp.sucesso) {
      dadosCarregados.clientes = resp.dados;
      renderizarClientes(resp.dados);
    }
    return;
  }

  if (aba === "clientes" && dadosCarregados.clientes) {
    renderizarClientes(dadosCarregados.clientes);
  }
}

// ── Renderizar Aba Vendas ──────────────────────
function renderizarVendas(dados) {
  const labels = dados.map((d) => formatarDataCurta(d.data));
  const receita = dados.map((d) => parseFloat(d.receita || 0));
  const bilhetes = dados.map((d) => parseInt(d.total_bilhetes || 0));

  // Destruir gráficos anteriores
  if (graficos.receita) {
    graficos.receita.destroy();
  }
  if (graficos.bilhetes) {
    graficos.bilhetes.destroy();
  }

  // Gráfico de receita
  graficos.receita = new Chart(
    document.getElementById("graficoReceita").getContext("2d"),
    {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Receita (Kz)",
            data: receita,
            backgroundColor: "rgba(37,99,235,0.7)",
            borderColor: "#2563EB",
            borderWidth: 1,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: { label: (ctx) => ` ${formatarMoeda(ctx.raw)}` },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "#F1F5F9" },
            ticks: { callback: (v) => formatarMoeda(v) },
          },
          x: { grid: { display: false } },
        },
      },
    },
  );

  // Gráfico de bilhetes
  graficos.bilhetes = new Chart(
    document.getElementById("graficoBilhetes").getContext("2d"),
    {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Bilhetes",
            data: bilhetes,
            borderColor: "#16A34A",
            backgroundColor: "rgba(22,163,74,0.08)",
            borderWidth: 2.5,
            pointBackgroundColor: "#16A34A",
            pointRadius: 4,
            fill: true,
            tension: 0.4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: { legend: { display: false } },
        scales: {
          y: { beginAtZero: true, grid: { color: "#F1F5F9" } },
          x: { grid: { display: false } },
        },
      },
    },
  );

  // Tabela de vendas por dia
  const tbody = document.getElementById("tabelaVendas");
  if (!dados.length) {
    tbody.innerHTML = `<tr><td colspan="4">
            <div class="estado-vazio">
                <i class="fa-solid fa-chart-bar"></i>
                <p>Sem dados no período</p>
            </div></td></tr>`;
    return;
  }

  tbody.innerHTML = dados
    .map(
      (d) => `
        <tr>
            <td>${formatarData(d.data)}</td>
            <td><span class="badge badge-info">${d.total_faturas}</span></td>
            <td><span class="badge badge-sucesso">${d.total_bilhetes}</span></td>
            <td><strong style="color:var(--cor-primaria)">${formatarMoeda(d.receita)}</strong></td>
        </tr>`,
    )
    .join("");
}

// ── Renderizar Aba Rotas ───────────────────────
function renderizarRotas(dados) {
  if (!dados.length) {
    ["tabelaRotas"].forEach((id) => {
      const el = document.getElementById(id);
      if (el)
        el.innerHTML = `<tr><td colspan="5">
                <div class="estado-vazio"><i class="fa-solid fa-route"></i>
                <p>Sem dados no período</p></div></td></tr>`;
    });
    return;
  }

  const cores = [
    "#2563EB",
    "#16A34A",
    "#D97706",
    "#DC2626",
    "#9333EA",
    "#0891B2",
    "#EA580C",
    "#65A30D",
  ];
  const labels = dados.map((r) => `${r.origem} → ${r.destino}`);

  if (graficos.rotas) {
    graficos.rotas.destroy();
  }
  if (graficos.bilhetesRota) {
    graficos.bilhetesRota.destroy();
  }

  graficos.rotas = new Chart(
    document.getElementById("graficoRotas").getContext("2d"),
    {
      type: "doughnut",
      data: {
        labels,
        datasets: [
          {
            data: dados.map((r) => parseFloat(r.receita_total || 0)),
            backgroundColor: cores,
            borderWidth: 2,
            borderColor: "white",
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "60%",
        plugins: {
          legend: {
            position: "right",
            labels: { font: { size: 11 }, padding: 10 },
          },
          tooltip: {
            callbacks: { label: (ctx) => ` ${formatarMoeda(ctx.raw)}` },
          },
        },
      },
    },
  );

  graficos.bilhetesRota = new Chart(
    document.getElementById("graficoBilhetesRota").getContext("2d"),
    {
      type: "bar",
      data: {
        labels,
        datasets: [
          {
            label: "Bilhetes",
            data: dados.map((r) => parseInt(r.total_bilhetes || 0)),
            backgroundColor: cores,
            borderRadius: 4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        indexAxis: "y",
        plugins: { legend: { display: false } },
        scales: {
          x: { beginAtZero: true, grid: { color: "#F1F5F9" } },
          y: { grid: { display: false } },
        },
      },
    },
  );

  document.getElementById("tabelaRotas").innerHTML = dados
    .map(
      (r, i) => `
        <tr>
            <td>
                <span class="badge" style="background:${cores[i % cores.length]}20;
                      color:${cores[i % cores.length]};font-weight:700">
                    ${i + 1}
                </span>
            </td>
            <td>
                <strong>${escaparHTML(r.origem)}</strong>
                <i class="fa-solid fa-arrow-right"
                   style="margin:0 6px;color:var(--cor-texto-claro);font-size:10px"></i>
                <strong>${escaparHTML(r.destino)}</strong>
            </td>
            <td><span class="badge badge-info">${r.total_viagens}</span></td>
            <td><span class="badge badge-sucesso">${r.total_bilhetes}</span></td>
            <td><strong style="color:var(--cor-primaria)">${formatarMoeda(r.receita_total)}</strong></td>
        </tr>`,
    )
    .join("");
}

// ── Renderizar Aba Ocupação ────────────────────
function renderizarOcupacao(dados) {
  const tbody = document.getElementById("tabelaOcupacao");

  if (!dados.length) {
    tbody.innerHTML = `<tr><td colspan="7">
            <div class="estado-vazio"><i class="fa-solid fa-chair"></i>
            <p>Sem dados no período</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = dados
    .map((v) => {
      const taxa = parseFloat(v.taxa_ocupacao || 0);
      const classeCorBarra =
        taxa >= 80 ? "taxa-alta" : taxa >= 50 ? "taxa-media" : "taxa-baixa";

      return `
        <tr>
            <td>
                <strong>${escaparHTML(v.origem)}</strong>
                <i class="fa-solid fa-arrow-right"
                   style="margin:0 4px;color:var(--cor-texto-claro);font-size:10px"></i>
                <strong>${escaparHTML(v.destino)}</strong>
            </td>
            <td>${formatarData(v.data_viagem)}</td>
            <td style="font-size:var(--tamanho-sm)">${escaparHTML(v.modelo)}</td>
            <td><span class="badge badge-neutro">${v.capacidade}</span></td>
            <td><span class="badge badge-perigo">${v.ocupados}</span></td>
            <td><span class="badge badge-sucesso">${v.disponiveis}</span></td>
            <td style="min-width:120px">
                <div style="display:flex;align-items:center;gap:8px">
                    <div style="flex:1">
                        <div style="font-size:var(--tamanho-xs);font-weight:600;
                                    margin-bottom:3px">${taxa}%</div>
                        <div class="taxa-barra">
                            <div class="taxa-preenchimento ${classeCorBarra}"
                                 style="width:${taxa}%"></div>
                        </div>
                    </div>
                </div>
            </td>
        </tr>`;
    })
    .join("");
}

// ── Renderizar Aba Clientes ────────────────────
function renderizarClientes(dados) {
  const tbody = document.getElementById("tabelaClientes");
  const medalhas = ["🥇", "🥈", "🥉"];

  if (!dados.length) {
    tbody.innerHTML = `<tr><td colspan="6">
            <div class="estado-vazio"><i class="fa-solid fa-users"></i>
            <p>Sem dados no período</p></div></td></tr>`;
    return;
  }

  tbody.innerHTML = dados
    .map(
      (c, i) => `
        <tr>
            <td style="font-size:18px;text-align:center">
                ${i < 3 ? medalhas[i] : `<span style="color:var(--cor-texto-claro)">${i + 1}</span>`}
            </td>
            <td>
                <div style="display:flex;align-items:center;gap:8px">
                    <div class="avatar" style="width:30px;height:30px;font-size:11px;flex-shrink:0">
                        ${c.nome.charAt(0).toUpperCase()}
                    </div>
                    <strong>${escaparHTML(c.nome)}</strong>
                </div>
            </td>
            <td style="color:var(--cor-texto-claro);font-size:var(--tamanho-sm)">
                ${escaparHTML(c.documento || "--")}
            </td>
            <td><span class="badge badge-info">${c.total_reservas}</span></td>
            <td><span class="badge badge-sucesso">${c.total_bilhetes}</span></td>
            <td><strong style="color:var(--cor-primaria)">
                ${formatarMoeda(c.valor_gasto || 0)}
            </strong></td>
        </tr>`,
    )
    .join("");
}

// ── Exportar CSV ───────────────────────────────
function exportarCsv() {
  const inicio = document.getElementById("dataInicio").value;
  const fim = document.getElementById("dataFim").value;

  if (!dadosCarregados.vendas) {
    Toast.aviso("Gere o relatório primeiro");
    return;
  }

  const cabecalho = ["Data", "Faturas", "Bilhetes", "Receita (Kz)"];
  const linhas = dadosCarregados.vendas.por_dia.map((d) => [
    formatarData(d.data),
    d.total_faturas,
    d.total_bilhetes,
    parseFloat(d.receita || 0).toFixed(2),
  ]);

  const csv = [cabecalho, ...linhas]
    .map((l) => l.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(";"))
    .join("\n");

  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `relatorio-vendas-${inicio}-a-${fim}.csv`;
  link.click();
  URL.revokeObjectURL(url);

  Toast.sucesso("CSV exportado com sucesso!");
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
  });
}

function formatarDataCurta(d) {
  if (!d) return "";
  const dt = new Date(d);
  return `${String(dt.getDate()).padStart(2, "0")}/${String(dt.getMonth() + 1).padStart(2, "0")}`;
}

function escaparHTML(str) {
  if (!str) return "";
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}
