const express = require("express");
const router = express.Router();
const viagemController = require("../controllers/viagemController");
const authMiddleware = require("../middlewares/authMiddleware");
const roleMiddleware = require("../middlewares/roleMiddleware");

router.use(authMiddleware);
router.get("/", viagemController.listar);
router.get("/:id", viagemController.buscarPorId);
router.post("/", viagemController.criar);
router.put("/:id", viagemController.atualizar);
router.delete("/:id", roleMiddleware("admin"), viagemController.excluir);

module.exports = router;
