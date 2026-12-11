// Proteger a página — exige login
Auth.exigirLogin();

// ── Variáveis globais ──────────────────────────
let graficoVendas = null;
let graficoOcupacao = null;

// ── Inicialização ──────────────────────────────
document.addEventListener("DOMContentLoaded", () => {
  carregarUsuario();
  configurarData();
  configurarSidebar();
  configurarPeriodo();
  carregarDashboard();
});

// ── Dados do usuário logado ────────────────────
function carregarUsuario() {
  const usuario = Auth.getUsuario();
  if (!usuario) return Auth.logout();

  // Preencher nome e perfil na sidebar
  document.getElementById("nomeUsuario").textContent = usuario.nome;
  document.getElementById("perfilUsuario").textContent = usuario.perfil;

  // Inicial do avatar
  document.getElementById("avatarUsuario").textContent = usuario.nome
    .charAt(0)
    .toUpperCase();

  // Mostrar seção admin apenas para admins
  if (usuario.perfil === "admin") {
    document.getElementById("secaoAdmin").style.display = "block";
  }

  // Logout
  document.getElementById("btnLogout").addEventListener("click", () => {
    if (confirm("Deseja realmente sair do sistema?")) {
      Auth.logout();
    }
  });
}

// ── Data no header ─────────────────────────────
function configurarData() {
  const agora = new Date();
  const opcoes = {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  };
  document.getElementById("headerData").textContent = agora.toLocaleDateString(
    "pt-AO",
    opcoes,
  );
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

// ── Seletor de período ─────────────────────────
function configurarPeriodo() {
  document.querySelectorAll(".periodo-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document
        .querySelectorAll(".periodo-btn")
        .forEach((b) => b.classList.remove("ativo"));
      btn.classList.add("ativo");
      carregarGraficoVendas(parseInt(btn.dataset.periodo));
    });
  });
}

// ── Carregar todos os dados do dashboard ───────
async function carregarDashboard() {
  await Promise.all([
    carregarEstatisticas(),
    carregarGraficoVendas(7),
    carregarGraficoOcupacao(),
    carregarProximasViagens(),
  ]);
}

// ── Estatísticas ───────────────────────────────
async function carregarEstatisticas() {
  try {
    const resp = await Api.get("/dashboard/estatisticas");

    if (resp.sucesso) {
      const d = resp.dados;
      document.getElementById("statViagens").textContent = d.viagens_hoje ?? 0;
      document.getElementById("statBilhetes").textContent = d.bilhetes_mes ?? 0;
      document.getElementById("statClientes").textContent =
        d.total_clientes ?? 0;
      document.getElementById("statReceita").textContent = formatarMoeda(
        d.receita_mes ?? 0,
      );
    }
  } catch {
    Toast.erro("Erro ao carregar estatísticas");
  }
}

// ── Gráfico de vendas (linha) ──────────────────
async function carregarGraficoVendas(dias = 7) {
  try {
    const resp = await Api.get(`/dashboard/vendas?dias=${dias}`);
    if (!resp.sucesso) return;

    const labels = resp.dados.map((d) => formatarDataCurta(d.data));
    const valores = resp.dados.map((d) => parseFloat(d.total || 0));

    if (graficoVendas) graficoVendas.destroy();

    const ctx = document.getElementById("graficoVendas").getContext("2d");

    graficoVendas = new Chart(ctx, {
      type: "line",
      data: {
        labels,
        datasets: [
          {
            label: "Receita (Kz)",
            data: valores,
            borderColor: "#2563EB",
            backgroundColor: "rgba(37,99,235,0.08)",
            borderWidth: 2.5,
            pointBackgroundColor: "#2563EB",
            pointRadius: 4,
            pointHoverRadius: 6,
            fill: true,
            tension: 0.4,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false },
          tooltip: {
            callbacks: {
              label: (ctx) => ` ${formatarMoeda(ctx.raw)}`,
            },
          },
        },
        scales: {
          y: {
            beginAtZero: true,
            grid: { color: "#F1F5F9" },
            ticks: {
              callback: (v) => formatarMoeda(v),
            },
          },
          x: {
            grid: { display: false },
          },
        },
      },
    });
  } catch {
    Toast.erro("Erro ao carregar gráfico de vendas");
  }
}

// ── Gráfico de ocupação (rosca) ────────────────
async function carregarGraficoOcupacao() {
  try {
    const resp = await Api.get("/dashboard/ocupacao");
    if (!resp.sucesso) return;

    const { ocupados, disponiveis } = resp.dados;

    if (graficoOcupacao) graficoOcupacao.destroy();

    const ctx = document.getElementById("graficoOcupacao").getContext("2d");

    graficoOcupacao = new Chart(ctx, {
      type: "doughnut",
      data: {
        labels: ["Ocupados", "Disponíveis"],
        datasets: [
          {
            data: [ocupados, disponiveis],
            backgroundColor: ["#2563EB", "#E2E8F0"],
            borderWidth: 0,
            hoverOffset: 6,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "72%",
        plugins: {
          legend: {
            position: "bottom",
            labels: {
              padding: 16,
              font: { size: 12 },
            },
          },
          tooltip: {
            callbacks: {
              label: (ctx) => {
                const total = ocupados + disponiveis;
                const pct =
                  total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
                return ` ${ctx.raw} lugares (${pct}%)`;
              },
            },
          },
        },
      },
    });
  } catch {
    Toast.erro("Erro ao carregar gráfico de ocupação");
  }
}

// ── Próximas viagens ───────────────────────────
async function carregarProximasViagens() {
  const tbody = document.getElementById("tabelaViagens");

  try {
    const resp = await Api.get("/dashboard/proximas-viagens");

    if (!resp.sucesso || !resp.dados.length) {
      tbody.innerHTML = `
                <tr>
                    <td colspan="7">
                        <div class="estado-vazio">
                            <i class="fa-solid fa-calendar-xmark"></i>
                            <p>Nenhuma viagem agendada</p>
                        </div>
                    </td>
                </tr>`;
      return;
    }

    tbody.innerHTML = resp.dados
      .map(
        (v) => `
            <tr>
                <td>
                    <strong>${v.origem}</strong>
                    <i class="fa-solid fa-arrow-right"
                       style="margin: 0 6px; color: var(--cor-texto-claro); font-size: 11px;">
                    </i>
                    <strong>${v.destino}</strong>
                </td>
                <td>${formatarData(v.data_viagem)}</td>
                <td>${formatarHora(v.hora_partida)}</td>
                <td>${v.modelo}</td>
                <td>
                    <span class="${
                      parseInt(v.lugares_disponiveis) > 0
                        ? "badge badge-sucesso"
                        : "badge badge-perigo"
                    }">
                        ${v.lugares_disponiveis} disponíveis
                    </span>
                </td>
                <td><strong>${formatarMoeda(v.preco)}</strong></td>
                <td>${badgeStatus(v.status)}</td>
            </tr>
        `,
      )
      .join("");
  } catch {
    tbody.innerHTML = `
            <tr><td colspan="7" style="text-align:center; color: var(--cor-perigo); padding: 24px;">
                Erro ao carregar viagens
            </td></tr>`;
  }
}

// ── Helpers de formatação ──────────────────────
function formatarMoeda(valor) {
  return new Intl.NumberFormat("pt-AO", {
    style: "currency",
    currency: "AOA",
    minimumFractionDigits: 2,
  }).format(valor);
}

function formatarData(dataStr) {
  if (!dataStr) return "--";
  return new Date(dataStr).toLocaleDateString("pt-AO", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
  });
}

function formatarDataCurta(dataStr) {
  if (!dataStr) return "";
  const d = new Date(dataStr);
  return `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
}

function formatarHora(horaStr) {
  if (!horaStr) return "--";
  return horaStr.substring(0, 5);
}

function badgeStatus(status) {
  const mapa = {
    agendada: "badge-info",
    em_curso: "badge-aviso",
    concluida: "badge-sucesso",
    cancelada: "badge-perigo",
  };
  const labels = {
    agendada: "Agendada",
    em_curso: "Em curso",
    concluida: "Concluída",
    cancelada: "Cancelada",
  };
  return `<span class="badge ${mapa[status] || "badge-neutro"}">
                ${labels[status] || status}
            </span>`;
}