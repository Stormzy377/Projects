const { query } = require("../config/database");

const Viagem = {
  async findAll({ data_inicio, data_fim, rota_id } = {}) {
    let sql = `
            SELECT v.id, v.data_viagem, v.hora_partida, v.preco, v.status,
                   r.origem, r.destino, r.distancia_km,
                   ve.modelo, ve.placa, ve.capacidade,
                   COUNT(l.id) FILTER (WHERE l.disponivel = true) AS lugares_disponiveis
            FROM viagens v
            JOIN rotas r    ON r.id = v.rota_id
            JOIN veiculos ve ON ve.id = v.veiculo_id
            LEFT JOIN lugares l ON l.viagem_id = v.id
        `;

    const params = [];
    const condicoes = [];

    if (data_inicio) {
      params.push(data_inicio);
      condicoes.push(`v.data_viagem >= $${params.length}`);
    }
    if (data_fim) {
      params.push(data_fim);
      condicoes.push(`v.data_viagem <= $${params.length}`);
    }
    if (rota_id) {
      params.push(rota_id);
      condicoes.push(`v.rota_id = $${params.length}`);
    }

    if (condicoes.length > 0) {
      sql += ` WHERE ` + condicoes.join(" AND ");
    }

    sql += ` GROUP BY v.id, r.id, ve.id ORDER BY v.data_viagem, v.hora_partida`;

    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const sql = `
            SELECT v.*, r.origem, r.destino, ve.modelo, ve.placa, ve.capacidade
            FROM viagens v
            JOIN rotas r     ON r.id = v.rota_id
            JOIN veiculos ve ON ve.id = v.veiculo_id
            WHERE v.id = $1
        `;
    const resultado = await query(sql, [id]);
    return resultado.rows[0];
  },

  async create({
    rota_id,
    veiculo_id,
    data_viagem,
    hora_partida,
    preco,
    criado_por,
  }) {
    const sql = `
            INSERT INTO viagens (rota_id, veiculo_id, data_viagem, hora_partida, preco, criado_por)
            VALUES ($1, $2, $3, $4, $5, $6)
            RETURNING *
        `;
    const resultado = await query(sql, [
      rota_id,
      veiculo_id,
      data_viagem,
      hora_partida,
      preco,
      criado_por,
    ]);
    return resultado.rows[0];
  },

  async update(
    id,
    { rota_id, veiculo_id, data_viagem, hora_partida, preco, status },
  ) {
    const sql = `
            UPDATE viagens
            SET rota_id = $1, veiculo_id = $2, data_viagem = $3,
                hora_partida = $4, preco = $5, status = $6
            WHERE id = $7
            RETURNING *
        `;
    const resultado = await query(sql, [
      rota_id,
      veiculo_id,
      data_viagem,
      hora_partida,
      preco,
      status,
      id,
    ]);
    return resultado.rows[0];
  },

  async delete(id) {
    // RN005: só exclui se não houver reservas confirmadas
    const verificacao = await query(
      `
            SELECT COUNT(*) FROM reservas r
            JOIN lugares l ON l.id = r.lugar_id
            WHERE l.viagem_id = $1 AND r.status = 'confirmada'
        `,
      [id],
    );

    if (parseInt(verificacao.rows[0].count) > 0) {
      throw new Error(
        "Não é possível excluir uma viagem com reservas confirmadas",
      );
    }

    const resultado = await query(`DELETE FROM viagens WHERE id = $1`, [id]);
    return resultado.rowCount > 0;
  },

  // Criar lugares automaticamente ao criar viagem
  async criarLugares(viagem_id, capacidade) {
    const valores = [];
    const params = [];

    for (let i = 1; i <= capacidade; i++) {
      valores.push(`($${params.length + 1}, $${params.length + 2})`);
      params.push(viagem_id, i);
    }

    const sql = `
            INSERT INTO lugares (viagem_id, numero)
            VALUES ${valores.join(", ")}
        `;
    await query(sql, params);
  },
};

module.exports = Viagem;