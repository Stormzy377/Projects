const { query } = require("../config/database");

const Cliente = {
  async findAll({ busca } = {}) {
    let sql = `
            SELECT id, nome, email, telefone, documento, ativo, criado_em
            FROM clientes
        `;
    const params = [];

    // Pesquisa dinâmica (RF003)
    if (busca) {
      sql += ` WHERE nome ILIKE $1 OR documento ILIKE $1`;
      params.push(`%${busca}%`);
    }

    sql += ` ORDER BY nome ASC`;
    const resultado = await query(sql, params);
    return resultado.rows;
  },

  async findById(id) {
    const sql = `
            SELECT id, nome, email, telefone, documento, ativo, criado_em
            FROM clientes WHERE id = $1
        `;
    const resultado = await query(sql, [id]);
    return resultado.rows[0];
  },

  async findByDocumento(documento) {
    const sql = `SELECT id FROM clientes WHERE documento = $1`;
    const resultado = await query(sql, [documento]);
    return resultado.rows[0];
  },

  async create({ nome, email, telefone, documento }) {
    const sql = `
            INSERT INTO clientes (nome, email, telefone, documento)
            VALUES ($1, $2, $3, $4)
            RETURNING *
        `;
    const resultado = await query(sql, [nome, email, telefone, documento]);
    return resultado.rows[0];
  },

  async update(id, { nome, email, telefone, documento }) {
    const sql = `
            UPDATE clientes
            SET nome = $1, email = $2, telefone = $3,
                documento = $4, atualizado_em = NOW()
            WHERE id = $5
            RETURNING *
        `;
    const resultado = await query(sql, [nome, email, telefone, documento, id]);
    return resultado.rows[0];
  },

  async delete(id) {
    const sql = `DELETE FROM clientes WHERE id = $1`;
    const resultado = await query(sql, [id]);
    return resultado.rowCount > 0;
  },
};

module.exports = Cliente;