const express = require("express");
const router = express.Router();
const veiculoController = require("../controllers/veiculoController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.use(authMiddleware);
router.get("/", veiculoController.listar);
router.get("/:id", veiculoController.buscarPorId);
router.post("/", veiculoController.criar);
router.put("/:id", veiculoController.atualizar);
router.delete("/:id", roleMiddleware("admin"), veiculoController.excluir);

module.exports = router;