const { query } = require("../config/database");

const Rota = {
  async findAll({ busca } = {}) {
    let sql = `SELECT * FROM rotas`;
    const params = [];

    if (busca) {
      params.push(`%${busca}%`);
      sql += ` WHERE origem ILIKE $1 OR destino ILIKE $1`;
    }

    sql += ` ORDER BY origem, destino`;
    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const resultado = await query(`SELECT * FROM rotas WHERE id = $1`, [id]);
    return resultado.rows[0];
  },

  async findDuplicada(origem, destino, excludeId = null) {
    let sql = `SELECT id FROM rotas WHERE origem ILIKE $1 AND destino ILIKE $2`;
    const params = [origem, destino];
    if (excludeId) {
      params.push(excludeId);
      sql += ` AND id != $3`;
    }
    const resultado = await query(sql, params);
    return resultado.rows[0];
  },

  async create({ origem, destino, distancia_km, duracao_min }) {
    const sql = `
            INSERT INTO rotas (origem, destino, distancia_km, duracao_min)
            VALUES ($1,$2,$3,$4) RETURNING *
        `;
    const resultado = await query(sql, [
      origem,
      destino,
      distancia_km,
      duracao_min,
    ]);
    return resultado.rows[0];
  },

  async update(id, { origem, destino, distancia_km, duracao_min, ativo }) {
    const sql = `
            UPDATE rotas SET origem=$1, destino=$2, distancia_km=$3,
            duracao_min=$4, ativo=$5 WHERE id=$6 RETURNING *
        `;
    const resultado = await query(sql, [
      origem,
      destino,
      distancia_km,
      duracao_min,
      ativo,
      id,
    ]);
    return resultado.rows[0];
  },

  async delete(id) {
    const resultado = await query(`DELETE FROM rotas WHERE id=$1`, [id]);
    return resultado.rowCount > 0;
  },
};

module.exports = Rota;