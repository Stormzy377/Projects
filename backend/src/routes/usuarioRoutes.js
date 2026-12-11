const express = require("express");
const router = express.Router();
const usuarioController = require("../controllers/usuarioController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.use(authMiddleware);

router.get("/", usuarioController.listar);
router.get("/:id", usuarioController.buscarPorId);
router.post("/", roleMiddleware("admin"), usuarioController.criar);
router.put("/:id", roleMiddleware("admin"), usuarioController.atualizar);
router.put("/:id/senha", usuarioController.alterarSenha);
router.delete("/:id", roleMiddleware("admin"), usuarioController.excluir);

module.exports = router;