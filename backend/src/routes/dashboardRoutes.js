const express = require("express");
const router = express.Router();
const dashboardController = require("../controllers/dashboardController");
const authMiddleware = require("../middlewares/authMiddleware");

router.use(authMiddleware);

router.get("/estatisticas", dashboardController.estatisticas);
router.get("/vendas", dashboardController.vendas);
router.get("/ocupacao", dashboardController.ocupacao);
router.get("/proximas-viagens", dashboardController.proximasViagens);

module.exports = router;