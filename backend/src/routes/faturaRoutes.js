const express = require("express");
const router = express.Router();
const faturaController = require("../controllers/faturaController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.use(authMiddleware);

router.get("/", faturaController.listar);
router.get("/:id", faturaController.buscarPorId);
router.get("/:id/pdf", faturaController.gerarPdf);
router.post("/", faturaController.emitir);
router.put("/:id/cancelar", roleMiddleware("admin"), faturaController.cancelar);

module.exports = router;