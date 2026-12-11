const express = require("express");
const router = express.Router();
const reservaController = require("../controllers/reservaController");
const authMiddleware = require("../middlewares/authMiddleware");

router.use(authMiddleware);

// IMPORTANTE: rota específica ANTES da rota com parâmetro genérico
router.get("/viagem/:viagem_id/lugares", reservaController.lugaresViagem);

router.get("/", reservaController.listar);
router.get("/:id", reservaController.buscarPorId);
router.post("/", reservaController.criar);
router.put("/:id/cancelar", reservaController.cancelar);

module.exports = router;
