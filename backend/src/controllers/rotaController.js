const Rota = require("../models/Rota");

const rotaController = {
  async listar(req, res) {
    try {
      const dados = await Rota.findAll({ busca: req.query.busca });
      return res.json({ sucesso: true, dados });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao listar rotas" });
    }
  },

  async buscarPorId(req, res) {
    try {
      const rota = await Rota.findById(req.params.id);
      if (!rota)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Rota não encontrada" });
      return res.json({ sucesso: true, dados: rota });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao buscar rota" });
    }
  },

  async criar(req, res) {
    try {
      const { origem, destino, distancia_km, duracao_min } = req.body;
      if (!origem || !destino)
        return res
          .status(400)
          .json({
            sucesso: false,
            mensagem: "Origem e destino são obrigatórios",
          });

      const duplicada = await Rota.findDuplicada(origem, destino);
      if (duplicada)
        return res
          .status(409)
          .json({ sucesso: false, mensagem: "Esta rota já está cadastrada" });

      const dados = await Rota.create({
        origem,
        destino,
        distancia_km,
        duracao_min,
      });
      return res
        .status(201)
        .json({ sucesso: true, mensagem: "Rota criada com sucesso", dados });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao criar rota" });
    }
  },

  async atualizar(req, res) {
    try {
      const { origem, destino, distancia_km, duracao_min, ativo } = req.body;
      const duplicada = await Rota.findDuplicada(
        origem,
        destino,
        req.params.id,
      );
      if (duplicada)
        return res
          .status(409)
          .json({
            sucesso: false,
            mensagem: "Já existe uma rota com esta origem e destino",
          });

      const dados = await Rota.update(req.params.id, {
        origem,
        destino,
        distancia_km,
        duracao_min,
        ativo,
      });
      if (!dados)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Rota não encontrada" });
      return res.json({
        sucesso: true,
        mensagem: "Rota atualizada com sucesso",
        dados,
      });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao atualizar rota" });
    }
  },

  async excluir(req, res) {
    try {
      const excluido = await Rota.delete(req.params.id);
      if (!excluido)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Rota não encontrada" });
      return res.json({ sucesso: true, mensagem: "Rota excluída com sucesso" });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao excluir rota" });
    }
  },
};

module.exports = rotaController;