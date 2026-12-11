const express = require("express");
const router = express.Router();
const rotaController = require("../controllers/rotaController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.use(authMiddleware);
router.get("/", rotaController.listar);
router.get("/:id", rotaController.buscarPorId);
router.post("/", rotaController.criar);
router.put("/:id", rotaController.atualizar);
router.delete("/:id", roleMiddleware("admin"), rotaController.excluir);

module.exports = router;