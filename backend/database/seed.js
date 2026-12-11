// Execute com: node database/seed.js

require("dotenv").config();
const bcrypt = require("bcryptjs");
const { query } = require("../src/config/database");

async function seed() {
  try {
    console.log("🌱 Iniciando seed do banco de dados...");

    // Hash da senha Admin@1234
    const senha_hash = await bcrypt.hash("Admin@1234", 10);

    // Inserir admin (se não existir)
    await query(
      `
            INSERT INTO usuarios (nome, email, senha_hash, perfil)
            VALUES ($1, $2, $3, $4)
            ON CONFLICT (email) DO NOTHING
        `,
      ["Administrador", "admin@sistema.com", senha_hash, "admin"],
    );

    // Inserir rotas de exemplo
    await query(`
            INSERT INTO rotas (origem, destino, distancia_km, duracao_min)
            VALUES
                ('Luanda', 'Benguela', 595.00, 480),
                ('Luanda', 'Huambo',   780.00, 600),
                ('Benguela', 'Lobito',  30.00,  35)
            ON CONFLICT (origem, destino) DO NOTHING
        `);

    // Inserir veículo de exemplo
    await query(`
            INSERT INTO veiculos (placa, modelo, tipo, capacidade)
            VALUES ('LD-45-23-AA', 'Mercedes Benz O400', 'onibus', 44)
            ON CONFLICT (placa) DO NOTHING
        `);

    console.log("Seed concluído com sucesso!");
    console.log("Admin: admin@sistema.com");
    console.log("Senha: Admin@1234");
    process.exit(0);
  } catch (erro) {
    console.error("Erro no seed:", erro.message);
    process.exit(1);
  }
}

seed();