const { query } = require("../config/database");

const relatorioController = {
  // GET /api/relatorios/vendas?data_inicio=&data_fim=
  async vendas(req, res) {
    try {
      const { data_inicio, data_fim } = req.query;

      if (!data_inicio || !data_fim) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "Informe data_inicio e data_fim",
        });
      }

      // Vendas por dia no período
      const porDia = await query(
        `
                SELECT
                    DATE(f.emitida_em)          AS data,
                    COUNT(f.id)                 AS total_faturas,
                    COALESCE(SUM(f.total), 0)   AS receita,
                    COUNT(b.id)                 AS total_bilhetes
                FROM faturas f
                LEFT JOIN bilhetes b ON b.fatura_id = f.id
                WHERE DATE(f.emitida_em) BETWEEN $1 AND $2
                AND f.status = 'emitida'
                GROUP BY DATE(f.emitida_em)
                ORDER BY data ASC
            `,
        [data_inicio, data_fim],
      );

      // Resumo geral do período
      const resumo = await query(
        `
                SELECT
                    COUNT(DISTINCT f.id)            AS total_faturas,
                    COALESCE(SUM(f.total), 0)       AS receita_total,
                    COUNT(b.id)                     AS total_bilhetes,
                    COUNT(DISTINCT f.cliente_id)    AS clientes_atendidos,
                    CASE
                        WHEN COUNT(b.id) > 0
                        THEN ROUND(SUM(f.total) / COUNT(b.id), 2)
                        ELSE 0
                    END                             AS ticket_medio
                FROM faturas f
                LEFT JOIN bilhetes b ON b.fatura_id = f.id
                WHERE DATE(f.emitida_em) BETWEEN $1 AND $2
                AND f.status = 'emitida'
            `,
        [data_inicio, data_fim],
      );

      return res.json({
        sucesso: true,
        dados: {
          resumo: resumo.rows[0],
          por_dia: porDia.rows,
        },
      });
    } catch (erro) {
      console.error(erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar relatório de vendas",
      });
    }
  },

  // GET /api/relatorios/rotas?data_inicio=&data_fim=
  async rotas(req, res) {
    try {
      const { data_inicio, data_fim } = req.query;

      const resultado = await query(
        `
                SELECT
                    ro.origem,
                    ro.destino,
                    COUNT(DISTINCT v.id)        AS total_viagens,
                    COUNT(b.id)                 AS total_bilhetes,
                    COALESCE(SUM(vi.preco), 0)  AS receita_total
                FROM rotas ro
                JOIN viagens v   ON v.rota_id = ro.id
                JOIN lugares l   ON l.viagem_id = v.id
                JOIN reservas r  ON r.lugar_id = l.id AND r.status = 'confirmada'
                JOIN bilhetes b  ON b.reserva_id = r.id
                JOIN viagens vi  ON vi.id = l.viagem_id
                WHERE ($1::date IS NULL OR DATE(b.emitido_em) >= $1::date)
                AND   ($2::date IS NULL OR DATE(b.emitido_em) <= $2::date)
                GROUP BY ro.id, ro.origem, ro.destino
                ORDER BY total_bilhetes DESC
            `,
        [data_inicio || null, data_fim || null],
      );

      return res.json({ sucesso: true, dados: resultado.rows });
    } catch (erro) {
      console.error(erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar relatório de rotas",
      });
    }
  },

  // GET /api/relatorios/ocupacao?data_inicio=&data_fim=
  async ocupacao(req, res) {
    try {
      const { data_inicio, data_fim } = req.query;

      const resultado = await query(
        `
                SELECT
                    v.id,
                    ro.origem,
                    ro.destino,
                    v.data_viagem,
                    v.hora_partida,
                    ve.modelo,
                    ve.capacidade,
                    COUNT(l.id)                                         AS total_lugares,
                    COUNT(l.id) FILTER (WHERE l.disponivel = false)     AS ocupados,
                    COUNT(l.id) FILTER (WHERE l.disponivel = true)      AS disponiveis,
                    ROUND(
                        COUNT(l.id) FILTER (WHERE l.disponivel = false)
                        * 100.0 / NULLIF(COUNT(l.id), 0), 1
                    )                                                   AS taxa_ocupacao
                FROM viagens v
                JOIN rotas    ro ON ro.id  = v.rota_id
                JOIN veiculos ve ON ve.id  = v.veiculo_id
                LEFT JOIN lugares l ON l.viagem_id = v.id
                WHERE ($1::date IS NULL OR v.data_viagem >= $1::date)
                AND   ($2::date IS NULL OR v.data_viagem <= $2::date)
                AND v.status != 'cancelada'
                GROUP BY v.id, ro.id, ve.id
                ORDER BY v.data_viagem DESC
            `,
        [data_inicio || null, data_fim || null],
      );

      return res.json({ sucesso: true, dados: resultado.rows });
    } catch (erro) {
      console.error(erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar relatório de ocupação",
      });
    }
  },

  // GET /api/relatorios/clientes?data_inicio=&data_fim=
  async clientes(req, res) {
    try {
      const { data_inicio, data_fim } = req.query;

      const resultado = await query(
        `
                SELECT
                    c.id,
                    c.nome,
                    c.documento,
                    c.telefone,
                    COUNT(DISTINCT r.id)        AS total_reservas,
                    COUNT(b.id)                 AS total_bilhetes,
                    COALESCE(SUM(f.total /
                        NULLIF((
                            SELECT COUNT(*) FROM bilhetes b2
                            WHERE b2.fatura_id = f.id
                        ), 0)
                    ), 0)                       AS valor_gasto
                FROM clientes c
                JOIN reservas r  ON r.cliente_id = c.id AND r.status = 'confirmada'
                JOIN bilhetes b  ON b.reserva_id = r.id
                JOIN faturas  f  ON f.id = b.fatura_id
                WHERE ($1::date IS NULL OR DATE(b.emitido_em) >= $1::date)
                AND   ($2::date IS NULL OR DATE(b.emitido_em) <= $2::date)
                GROUP BY c.id, c.nome, c.documento, c.telefone
                ORDER BY total_bilhetes DESC
                LIMIT 20
            `,
        [data_inicio || null, data_fim || null],
      );

      return res.json({ sucesso: true, dados: resultado.rows });
    } catch (erro) {
      console.error(erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar relatório de clientes",
      });
    }
  },
};

module.exports = relatorioController;
