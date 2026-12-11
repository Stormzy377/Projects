// Responsabilidade: gerenciar a conexão com o PostgreSQL

const { Pool } = require("pg");
require("dotenv").config();

// Pool = conjunto de conexões reutilizáveis
// Mais eficiente que abrir/fechar uma conexão por requisição
const pool = new Pool({
  host: process.env.DB_HOST,
  port: process.env.DB_PORT,
  database: process.env.DB_NAME,
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,

  // Configurações do pool
  max: 10, // máximo de conexões simultâneas
  idleTimeoutMillis: 30000, // fecha conexão ociosa após 30s
  connectionTimeoutMillis: 2000, // timeout ao tentar conectar
});

// Evento disparado a cada nova conexão
pool.on("connect", () => {
  console.log("Conexão com PostgreSQL estabelecida");
});

// Evento disparado em caso de erro
pool.on("error", (err) => {
  console.error("Erro inesperado no pool do PostgreSQL:", err);
  process.exit(-1);
});

// Função helper para executar queries
// Usaremos ela em todos os Models
const query = (text, params) => pool.query(text, params);

// Função para transações (múltiplas queries atômicas)
const getClient = () => pool.connect();

module.exports = { query, getClient, pool };