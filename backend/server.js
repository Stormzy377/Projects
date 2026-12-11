require("dotenv").config();
const express = require("express");
const cors = require("cors");
const path = require("path");

// Importar rotas
const authRoutes = require("./src/routes/authRoutes");
const usuarioRoutes = require("./src/routes/usuarioRoutes");
const clienteRoutes = require("./src/routes/clienteRoutes");
const veiculoRoutes = require("./src/routes/veiculoRoutes");
const rotaRoutes = require("./src/routes/rotaRoutes");
const viagemRoutes = require("./src/routes/viagemRoutes");
const reservaRoutes = require("./src/routes/reservaRoutes");
const faturaRoutes = require("./src/routes/faturaRoutes");
const dashboardRoutes = require("./src/routes/dashboardRoutes");
const relatorioRoutes = require("./src/routes/relatorioRoutes");

// Importar middleware de erros
const errorMiddleware = require("./src/middlewares/errorMiddleware");

const app = express();

// ─── Middlewares Globais ──────────────────────────────
app.use(
  cors({
    origin: "*", // Em produção: especifique o domínio do frontend
    methods: ["GET", "POST", "PUT", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  }),
);

app.use(express.json()); // lê JSON no body
app.use(express.urlencoded({ extended: true })); // lê form data

// Servir arquivos estáticos (PDFs gerados)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

// ─── Rotas da API ─────────────────────────────────────
app.use("/api/auth", authRoutes);
app.use("/api/usuarios", usuarioRoutes);
app.use("/api/clientes", clienteRoutes);
app.use("/api/veiculos", veiculoRoutes);
app.use("/api/rotas", rotaRoutes);
app.use("/api/viagens", viagemRoutes);
app.use("/api/reservas", reservaRoutes);
app.use("/api/relatorios", relatorioRoutes);
app.use("/api/faturas", faturaRoutes);
app.use("/api/dashboard", dashboardRoutes);

// Rota de saúde da API
app.get("/api/health", (req, res) => {
  res.json({
    sucesso: true,
    mensagem: "API funcionando",
    ambiente: process.env.NODE_ENV,
    timestamp: new Date().toISOString(),
  });
});

// Rota não encontrada
app.use((req, res) => {
  res.status(404).json({
    sucesso: false,
    mensagem: `Rota ${req.method} ${req.path} não encontrada`,
  });
});

// Middleware de erros (deve ser o último)
app.use(errorMiddleware);

// ─── Iniciar Servidor ─────────────────────────────────
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Servidor rodando em http://localhost:${PORT}`);
  console.log(`Ambiente: ${process.env.NODE_ENV}`);
  console.log(`Health check: http://localhost:${PORT}/api/health`);
});