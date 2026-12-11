Auth.exigirLogin();

let carrinho = JSON.parse(localStorage.getItem("carrinho") || "[]");

document.addEventListener("DOMContentLoaded", () => {
  carregarUsuario();
  configurarSidebar();
  renderizarCarrinho();

  document
    .getElementById("btnLimparCarrinho")
    ?.addEventListener("click", limparCarrinho);

  document
    .getElementById("btnFinalizar")
    ?.addEventListener("click", finalizarCompra);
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

function renderizarCarrinho() {
  // Atualizar badge e subtítulo
  document.getElementById("badgeCarrinho").textContent = carrinho.length;
  document.getElementById("subtituloCarrinho").textContent =
    `${carrinho.length} item(s) no carrinho`;

  if (!carrinho.length) {
    document.getElementById("carrinhoVazio").style.display = "block";
    document.getElementById("carrinhoConteudo").style.display = "none";
    return;
  }

  document.getElementById("carrinhoVazio").style.display = "none";
  document.getElementById("carrinhoConteudo").style.display = "block";

  // Renderizar itens
  const lista = document.getElementById("listaItens");
  lista.innerHTML = carrinho
    .map(
      (item, i) => `
        <div class="item-carrinho">
            <div class="item-icone">
                <i class="fa-solid fa-chair"></i>
            </div>
            <div class="item-info">
                <strong>${item.origem} → ${item.destino}</strong>
                <small>
                    ${formatarData(item.data_viagem)} às ${item.hora_partida?.substring(0, 5)}
                    &nbsp;·&nbsp; Lugar <strong>${item.lugar_numero}</strong>
                    &nbsp;·&nbsp; ${item.cliente_nome}
                    &nbsp;·&nbsp; ${item.veiculo_modelo}
                </small>
            </div>
            <div class="item-preco">${formatarMoeda(item.preco)}</div>
            <button class="btn btn-perigo btn-sm" onclick="removerItem(${i})" title="Remover">
                <i class="fa-solid fa-trash"></i>
            </button>
        </div>`,
    )
    .join("");

  // Resumo agrupado por cliente
  const porCliente = {};
  carrinho.forEach((item) => {
    if (!porCliente[item.cliente_nome]) porCliente[item.cliente_nome] = 0;
    porCliente[item.cliente_nome] += item.preco;
  });

  const resumo = document.getElementById("resumoCheckout");
  resumo.innerHTML = Object.entries(porCliente)
    .map(
      ([nome, total]) => `
        <div class="checkout-linha">
            <span>${nome}</span>
            <span>${formatarMoeda(total)}</span>
        </div>`,
    )
    .join("");

  const totalGeral = carrinho.reduce((s, i) => s + i.preco, 0);
  document.getElementById("totalGeral").textContent = formatarMoeda(totalGeral);
}

function removerItem(index) {
  carrinho.splice(index, 1);
  localStorage.setItem("carrinho", JSON.stringify(carrinho));
  renderizarCarrinho();
  Toast.info("Item removido do carrinho");
}

function limparCarrinho() {
  if (!confirm("Limpar todos os itens do carrinho?")) return;
  carrinho = [];
  localStorage.setItem("carrinho", JSON.stringify(carrinho));
  renderizarCarrinho();
  Toast.info("Carrinho limpo");
}

// ── Finalizar compra ───────────────────────────
async function finalizarCompra() {
  if (!carrinho.length) return;

  // Agrupar por cliente para criar uma fatura por cliente
  const porCliente = {};
  carrinho.forEach((item) => {
    if (!porCliente[item.cliente_id]) {
      porCliente[item.cliente_id] = {
        cliente_id: item.cliente_id,
        cliente_nome: item.cliente_nome,
        itens: [],
      };
    }
    porCliente[item.cliente_id].itens.push(item);
  });

  const btn = document.getElementById("btnFinalizar");
  btn.disabled = true;
  btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Processando...';

  try {
    const faturas_criadas = [];

    for (const grupo of Object.values(porCliente)) {
      // 1. Criar reservas para cada lugar
      const reserva_ids = [];
      for (const item of grupo.itens) {
        const resp = await Api.post("/reservas", {
          cliente_id: item.cliente_id,
          lugar_id: item.lugar_id,
        });

        if (!resp.sucesso) {
          Toast.erro(
            `Erro ao reservar lugar ${item.lugar_numero}: ${resp.mensagem}`,
          );
          continue;
        }
        reserva_ids.push(resp.dados.id);
      }

      if (!reserva_ids.length) continue;

      // 2. Emitir fatura
      const total = grupo.itens.reduce((s, i) => s + i.preco, 0);
      const respFatura = await Api.post("/faturas", {
        cliente_id: grupo.cliente_id,
        reserva_ids,
        total,
      });

      if (respFatura.sucesso) {
        faturas_criadas.push(respFatura.dados.id);
      } else {
        Toast.erro(`Erro ao emitir fatura: ${respFatura.mensagem}`);
      }
    }

    if (faturas_criadas.length) {
      // Limpar carrinho
      localStorage.removeItem("carrinho");
      carrinho = [];

      Toast.sucesso(
        `${faturas_criadas.length} fatura(s) emitida(s) com sucesso!`,
      );

      setTimeout(() => {
        window.location.href = "faturas.html";
      }, 1500);
    }
  } catch {
    Toast.erro("Erro ao processar compra");
  } finally {
    btn.disabled = false;
    btn.innerHTML =
      '<i class="fa-solid fa-check-circle"></i> Finalizar e Emitir Fatura';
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
