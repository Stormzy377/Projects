// Responsabilidade: registrar e consultar tentativas de login

const { query } = require("../config/database");

const TentativaLogin = {
  // Registrar tentativa (bem-sucedida ou não)
  async registrar({ email, ip_address, sucesso }) {
    const sql = `
            INSERT INTO tentativas_login (email, ip_address, sucesso)
            VALUES ($1, $2, $3)
        `;
    await query(sql, [email, ip_address, sucesso]);
  },

  // Contar tentativas falhas recentes (últimos 30 min)
  async contarFalhasRecentes(email) {
    const sql = `
            SELECT COUNT(*) as total
            FROM tentativas_login
            WHERE email = $1
              AND sucesso = false
              AND tentado_em >= NOW() - INTERVAL '30 minutes'
        `;
    const resultado = await query(sql, [email]);
    return parseInt(resultado.rows[0].total);
  },
};

module.exports = TentativaLogin;