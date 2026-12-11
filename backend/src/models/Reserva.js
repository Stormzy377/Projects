const { query, getClient } = require("../config/database");

const Reserva = {
  async findAll({ status, cliente_id, viagem_id } = {}) {
    let sql = `
            SELECT
                r.id, r.status, r.data_reserva,
                c.nome    AS cliente_nome,
                c.documento AS cliente_documento,
                v.data_viagem, v.hora_partida,
                ro.origem, ro.destino,
                l.numero  AS lugar_numero,
                vi.preco,
                u.nome    AS operador_nome
            FROM reservas r
            JOIN clientes c  ON c.id = r.cliente_id
            JOIN lugares  l  ON l.id = r.lugar_id
            JOIN viagens  v  ON v.id = l.viagem_id
            JOIN rotas    ro ON ro.id = v.rota_id
            JOIN veiculos vi_v ON vi_v.id = v.veiculo_id
            JOIN viagens  vi  ON vi.id = l.viagem_id
            JOIN usuarios u  ON u.id = r.usuario_id
        `;
    const params = [];
    const conds = [];

    if (status) {
      params.push(status);
      conds.push(`r.status = $${params.length}`);
    }
    if (cliente_id) {
      params.push(cliente_id);
      conds.push(`r.cliente_id = $${params.length}`);
    }
    if (viagem_id) {
      params.push(viagem_id);
      conds.push(`l.viagem_id = $${params.length}`);
    }

    if (conds.length) sql += " WHERE " + conds.join(" AND ");
    sql += " ORDER BY r.data_reserva DESC";

    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const sql = `
            SELECT
                r.*,
                c.nome    AS cliente_nome,
                c.documento,
                ro.origem, ro.destino,
                v.data_viagem, v.hora_partida, v.preco,
                l.numero  AS lugar_numero,
                ve.modelo AS veiculo_modelo,
                ve.placa  AS veiculo_placa
            FROM reservas r
            JOIN clientes c  ON c.id = r.cliente_id
            JOIN lugares  l  ON l.id = r.lugar_id
            JOIN viagens  v  ON v.id = l.viagem_id
            JOIN rotas    ro ON ro.id = v.rota_id
            JOIN veiculos ve ON ve.id = v.veiculo_id
            WHERE r.id = $1
        `;
    const resultado = await query(sql, [id]);
    return resultado.rows[0];
  },

  // Busca todos os lugares de uma viagem com status de reserva
  async findLugaresPorViagem(viagem_id) {
    const sql = `
            SELECT
                l.id, l.numero, l.disponivel,
                r.id     AS reserva_id,
                r.status AS reserva_status,
                c.nome   AS cliente_nome
            FROM lugares l
            LEFT JOIN reservas r ON r.lugar_id = l.id
                AND r.status != 'cancelada'
            LEFT JOIN clientes c ON c.id = r.cliente_id
            WHERE l.viagem_id = $1
            ORDER BY l.numero ASC
        `;
    const resultado = await query(sql, [viagem_id]);
    return resultado.rows;
  },

  // Criar reserva com transação — garante atomicidade
  async criar(cliente_id, lugar_id, usuario_id) {
    const client = await getClient();

    try {
      await client.query("BEGIN");

      // 1. Verificar se lugar ainda está disponível
      const lugarCheck = await client.query(
        `SELECT id, disponivel FROM lugares WHERE id = $1 FOR UPDATE`,
        [lugar_id],
      );

      if (!lugarCheck.rows[0] || !lugarCheck.rows[0].disponivel) {
        await client.query("ROLLBACK");
        throw new Error("Este lugar já foi reservado");
      }

      // 2. Criar a reserva
      const reserva = await client.query(
        `
                INSERT INTO reservas (cliente_id, lugar_id, usuario_id, status)
                VALUES ($1, $2, $3, 'pendente')
                RETURNING *
            `,
        [cliente_id, lugar_id, usuario_id],
      );

      // 3. Marcar lugar como indisponível
      await client.query(
        `UPDATE lugares SET disponivel = false WHERE id = $1`,
        [lugar_id],
      );

      await client.query("COMMIT");
      return reserva.rows[0];
    } catch (erro) {
      await client.query("ROLLBACK");
      throw erro;
    } finally {
      client.release();
    }
  },

  // Confirmar reserva (ao finalizar fatura)
  async confirmar(id, client = null) {
    const db = client || { query: query };
    await db.query(`UPDATE reservas SET status = 'confirmada' WHERE id = $1`, [
      id,
    ]);
  },

  // Cancelar reserva e liberar lugar
  async cancelar(id) {
    const client = await getClient();
    try {
      await client.query("BEGIN");

      const reserva = await client.query(
        `SELECT lugar_id FROM reservas WHERE id = $1`,
        [id],
      );
      if (!reserva.rows[0]) throw new Error("Reserva não encontrada");

      await client.query(
        `UPDATE reservas SET status = 'cancelada' WHERE id = $1`,
        [id],
      );
      await client.query(`UPDATE lugares SET disponivel = true WHERE id = $1`, [
        reserva.rows[0].lugar_id,
      ]);

      await client.query("COMMIT");
    } catch (erro) {
      await client.query("ROLLBACK");
      throw erro;
    } finally {
      client.release();
    }
  },
};

module.exports = Reserva;