const express = require("express");
const router = express.Router();
const relatorioController = require("../controllers/relatorioController");
const authMiddleware = require("../middlewares/authMiddleware");

router.use(authMiddleware);

router.get("/vendas", relatorioController.vendas);
router.get("/rotas", relatorioController.rotas);
router.get("/ocupacao", relatorioController.ocupacao);
router.get("/clientes", relatorioController.clientes);

module.exports = router;