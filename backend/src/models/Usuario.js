// Responsabilidade: todas as queries relacionadas a usuários

const { query } = require("../config/database");

const Usuario = {
  // Buscar todos os usuários (sem retornar a senha)
  async findAll() {
    const sql = `
            SELECT id, nome, email, perfil, ativo,
                   tentativas, bloqueado_ate, criado_em
            FROM usuarios
            ORDER BY nome ASC
        `;
    const resultado = await query(sql);
    return resultado.rows;
  },

  // Buscar usuário por ID
  async findById(id) {
    const sql = `
            SELECT id, nome, email, perfil, ativo,
                   tentativas, bloqueado_ate, criado_em
            FROM usuarios
            WHERE id = $1
        `;
    const resultado = await query(sql, [id]);
    return resultado.rows[0]; // retorna objeto ou undefined
  },

  // Buscar usuário por email (inclui senha para autenticação)
  async findByEmail(email) {
    const sql = `
            SELECT id, nome, email, senha_hash, perfil,
                   ativo, tentativas, bloqueado_ate
            FROM usuarios
            WHERE email = $1
        `;
    const resultado = await query(sql, [email]);
    return resultado.rows[0];
  },

  // Criar novo usuário
  async create({ nome, email, senha_hash, perfil }) {
    const sql = `
            INSERT INTO usuarios (nome, email, senha_hash, perfil)
            VALUES ($1, $2, $3, $4)
            RETURNING id, nome, email, perfil, ativo, criado_em
        `;
    const resultado = await query(sql, [nome, email, senha_hash, perfil]);
    return resultado.rows[0];
  },

  // Atualizar usuário
  async update(id, { nome, email, perfil, ativo }) {
    const sql = `
            UPDATE usuarios
            SET nome = $1, email = $2, perfil = $3,
                ativo = $4, atualizado_em = NOW()
            WHERE id = $5
            RETURNING id, nome, email, perfil, ativo
        `;
    const resultado = await query(sql, [nome, email, perfil, ativo, id]);
    return resultado.rows[0];
  },

  // Excluir usuário
  async delete(id) {
    const sql = `DELETE FROM usuarios WHERE id = $1`;
    const resultado = await query(sql, [id]);
    return resultado.rowCount > 0;
  },

  // Incrementar tentativas de login falhas
  async incrementarTentativas(email) {
    const sql = `
            UPDATE usuarios
            SET tentativas = tentativas + 1,
                bloqueado_ate = CASE
                    WHEN tentativas + 1 >= $2
                    THEN NOW() + INTERVAL '30 minutes'
                    ELSE bloqueado_ate
                END
            WHERE email = $1
            RETURNING tentativas, bloqueado_ate
        `;
    const maxTentativas = process.env.MAX_LOGIN_ATTEMPTS || 5;
    const resultado = await query(sql, [email, maxTentativas]);
    return resultado.rows[0];
  },

  // Resetar tentativas após login bem-sucedido
  async resetarTentativas(email) {
    const sql = `
            UPDATE usuarios
            SET tentativas = 0, bloqueado_ate = NULL
            WHERE email = $1
        `;
    await query(sql, [email]);
  },
};

module.exports = Usuario;