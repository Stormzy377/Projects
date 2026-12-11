const { query } = require("../config/database");

const dashboardController = {
  // GET /api/dashboard/estatisticas
  async estatisticas(req, res) {
    try {
      // Viagens hoje
      const viagensHoje = await query(`
                SELECT COUNT(*) FROM viagens
                WHERE data_viagem = CURRENT_DATE
                AND status != 'cancelada'
            `);

      // Bilhetes emitidos no mês
      const bilhetesMes = await query(`
                SELECT COUNT(*) FROM bilhetes
                WHERE DATE_TRUNC('month', emitido_em) = DATE_TRUNC('month', NOW())
            `);

      // Total de clientes ativos
      const totalClientes = await query(`
                SELECT COUNT(*) FROM clientes WHERE ativo = true
            `);

      // Receita do mês
      const receitaMes = await query(`
                SELECT COALESCE(SUM(total), 0) AS total
                FROM faturas
                WHERE DATE_TRUNC('month', emitida_em) = DATE_TRUNC('month', NOW())
                AND status = 'emitida'
            `);

      return res.json({
        sucesso: true,
        dados: {
          viagens_hoje: parseInt(viagensHoje.rows[0].count),
          bilhetes_mes: parseInt(bilhetesMes.rows[0].count),
          total_clientes: parseInt(totalClientes.rows[0].count),
          receita_mes: parseFloat(receitaMes.rows[0].total),
        },
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao carregar estatísticas",
      });
    }
  },

  // GET /api/dashboard/vendas?dias=7
  async vendas(req, res) {
    try {
      const dias = parseInt(req.query.dias) || 7;

      const resultado = await query(
        `
                SELECT
                    DATE(emitida_em) AS data,
                    COALESCE(SUM(total), 0) AS total,
                    COUNT(*) AS quantidade
                FROM faturas
                WHERE emitida_em >= NOW() - ($1 || ' days')::INTERVAL
                AND status = 'emitida'
                GROUP BY DATE(emitida_em)
                ORDER BY data ASC
            `,
        [dias],
      );

      // Preencher dias sem dados com zero
      const dados = preencherDias(resultado.rows, dias);

      return res.json({ sucesso: true, dados });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao carregar dados de vendas",
      });
    }
  },

  // GET /api/dashboard/ocupacao
  async ocupacao(req, res) {
    try {
      const resultado = await query(`
                SELECT
                    COUNT(*) FILTER (WHERE disponivel = false) AS ocupados,
                    COUNT(*) FILTER (WHERE disponivel = true)  AS disponiveis
                FROM lugares l
                JOIN viagens v ON v.id = l.viagem_id
                WHERE v.data_viagem >= CURRENT_DATE
                AND v.status != 'cancelada'
            `);

      return res.json({
        sucesso: true,
        dados: {
          ocupados: parseInt(resultado.rows[0].ocupados) || 0,
          disponiveis: parseInt(resultado.rows[0].disponiveis) || 0,
        },
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao carregar ocupação",
      });
    }
  },

  // GET /api/dashboard/proximas-viagens
  async proximasViagens(req, res) {
    try {
      const resultado = await query(`
                SELECT
                    v.id, v.data_viagem, v.hora_partida,
                    v.preco, v.status,
                    r.origem, r.destino,
                    ve.modelo, ve.placa,
                    COUNT(l.id) FILTER (WHERE l.disponivel = true)
                        AS lugares_disponiveis
                FROM viagens v
                JOIN rotas r      ON r.id = v.rota_id
                JOIN veiculos ve  ON ve.id = v.veiculo_id
                LEFT JOIN lugares l ON l.viagem_id = v.id
                WHERE v.data_viagem >= CURRENT_DATE
                AND v.status != 'cancelada'
                GROUP BY v.id, r.id, ve.id
                ORDER BY v.data_viagem, v.hora_partida
                LIMIT 8
            `);

      return res.json({ sucesso: true, dados: resultado.rows });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao carregar próximas viagens",
      });
    }
  },
};

// Preenche dias sem dados com valor zero
function preencherDias(rows, dias) {
  const mapa = {};
  rows.forEach((r) => {
    mapa[r.data.toISOString().split("T")[0]] = r;
  });

  const resultado = [];
  for (let i = dias - 1; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const chave = d.toISOString().split("T")[0];
    resultado.push({
      data: chave,
      total: mapa[chave]?.total || 0,
      quantidade: mapa[chave]?.quantidade || 0,
    });
  }
  return resultado;
}

module.exports = dashboardController;