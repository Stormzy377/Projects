const { query, getClient } = require("../config/database");
const { v4: uuidv4 } = require("uuid");

const Fatura = {
  async findAll({ cliente_id, data_inicio, data_fim } = {}) {
    let sql = `
            SELECT
                f.id, f.total, f.status, f.emitida_em, f.pdf_path,
                c.nome  AS cliente_nome,
                c.documento,
                u.nome  AS operador_nome,
                COUNT(b.id) AS total_bilhetes
            FROM faturas f
            JOIN clientes c ON c.id = f.cliente_id
            JOIN usuarios u ON u.id = f.usuario_id
            LEFT JOIN bilhetes b ON b.fatura_id = f.id
        `;
    const params = [];
    const conds = [];

    if (cliente_id) {
      params.push(cliente_id);
      conds.push(`f.cliente_id = $${params.length}`);
    }
    if (data_inicio) {
      params.push(data_inicio);
      conds.push(`DATE(f.emitida_em) >= $${params.length}`);
    }
    if (data_fim) {
      params.push(data_fim);
      conds.push(`DATE(f.emitida_em) <= $${params.length}`);
    }

    if (conds.length) sql += " WHERE " + conds.join(" AND ");
    sql += " GROUP BY f.id, c.id, u.id ORDER BY f.emitida_em DESC";

    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const sql = `
            SELECT
                f.*,
                c.nome      AS cliente_nome,
                c.documento AS cliente_documento,
                c.telefone  AS cliente_telefone,
                u.nome      AS operador_nome
            FROM faturas f
            JOIN clientes c ON c.id = f.cliente_id
            JOIN usuarios u ON u.id = f.usuario_id
            WHERE f.id = $1
        `;
    const resultado = await query(sql, [id]);
    return resultado.rows[0];
  },

  async findBilhetes(fatura_id) {
    const sql = `
            SELECT
                b.id, b.codigo, b.emitido_em,
                c.nome       AS cliente_nome,
                ro.origem, ro.destino,
                v.data_viagem, v.hora_partida, v.preco,
                l.numero     AS lugar_numero,
                ve.modelo    AS veiculo_modelo,
                ve.placa     AS veiculo_placa
            FROM bilhetes b
            JOIN reservas r  ON r.id  = b.reserva_id
            JOIN clientes c  ON c.id  = r.cliente_id
            JOIN lugares  l  ON l.id  = r.lugar_id
            JOIN viagens  v  ON v.id  = l.viagem_id
            JOIN rotas    ro ON ro.id = v.rota_id
            JOIN veiculos ve ON ve.id = v.veiculo_id
            WHERE b.fatura_id = $1
            ORDER BY l.numero ASC
        `;
    const resultado = await query(sql, [fatura_id]);
    return resultado.rows;
  },

  // Emitir fatura com múltiplas reservas — transação completa
  async emitir(cliente_id, reserva_ids, usuario_id, total) {
    const client = await getClient();

    try {
      await client.query("BEGIN");

      // 1. Criar fatura
      const fatura = await client.query(
        `
                INSERT INTO faturas (cliente_id, usuario_id, total, status)
                VALUES ($1, $2, $3, 'emitida')
                RETURNING *
            `,
        [cliente_id, usuario_id, total],
      );

      const fatura_id = fatura.rows[0].id;

      // 2. Para cada reserva: confirmar + gerar bilhete
      for (const reserva_id of reserva_ids) {
        // Confirmar reserva
        await client.query(
          `UPDATE reservas SET status = 'confirmada' WHERE id = $1`,
          [reserva_id],
        );

        // Gerar código único do bilhete
        const codigo = `BIL-${Date.now()}-${Math.random()
          .toString(36)
          .substring(2, 7)
          .toUpperCase()}`;

        // Criar bilhete
        await client.query(
          `
                    INSERT INTO bilhetes (reserva_id, fatura_id, codigo)
                    VALUES ($1, $2, $3)
                `,
          [reserva_id, fatura_id, codigo],
        );
      }

      await client.query("COMMIT");
      return fatura.rows[0];
    } catch (erro) {
      await client.query("ROLLBACK");
      throw erro;
    } finally {
      client.release();
    }
  },

  async cancelar(id) {
    await query(`UPDATE faturas SET status = 'cancelada' WHERE id = $1`, [id]);
  },

  async atualizarPdf(id, pdf_path) {
    await query(`UPDATE faturas SET pdf_path = $1 WHERE id = $2`, [
      pdf_path,
      id,
    ]);
  },
};

module.exports = Fatura;