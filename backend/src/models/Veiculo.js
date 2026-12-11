const { query } = require("../config/database");

const Veiculo = {
  async findAll({ busca, tipo } = {}) {
    let sql = `SELECT * FROM veiculos`;
    const params = [];
    const condicoes = [];

    if (busca) {
      params.push(`%${busca}%`);
      condicoes.push(
        `(placa ILIKE $${params.length} OR modelo ILIKE $${params.length})`,
      );
    }
    if (tipo) {
      params.push(tipo);
      condicoes.push(`tipo = $${params.length}`);
    }

    if (condicoes.length) sql += " WHERE " + condicoes.join(" AND ");
    sql += " ORDER BY modelo ASC";

    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const resultado = await query(`SELECT * FROM veiculos WHERE id = $1`, [id]);
    return resultado.rows[0];
  },

  async findByPlaca(placa) {
    const resultado = await query(`SELECT id FROM veiculos WHERE placa = $1`, [
      placa,
    ]);
    return resultado.rows[0];
  },

  async create({ modelo, placa, tipo, capacidade }) {
    const sql = `
            INSERT INTO veiculos (modelo, placa, tipo, capacidade)
            VALUES ($1, $2, $3, $4) RETURNING *
        `;
    const resultado = await query(sql, [modelo, placa, tipo, capacidade]);
    return resultado.rows[0];
  },

  async update(id, { modelo, placa, tipo, capacidade, ativo }) {
    const sql = `
            UPDATE veiculos SET modelo=$1, placa=$2, tipo=$3,
            capacidade=$4, ativo=$5 WHERE id=$6 RETURNING *
        `;
    const resultado = await query(sql, [
      modelo,
      placa,
      tipo,
      capacidade,
      ativo,
      id,
    ]);
    return resultado.rows[0];
  },

  async delete(id) {
    const resultado = await query(`DELETE FROM veiculos WHERE id=$1`, [id]);
    return resultado.rowCount > 0;
  },
};

module.exports = Veiculo;