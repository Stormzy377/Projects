const Veiculo = require("../models/Veiculo");

const veiculoController = {
  async listar(req, res) {
    try {
      const { busca, tipo } = req.query;
      const dados = await Veiculo.findAll({ busca, tipo });
      return res.json({ sucesso: true, dados });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao listar veículos" });
    }
  },

  async buscarPorId(req, res) {
    try {
      const veiculo = await Veiculo.findById(req.params.id);
      if (!veiculo)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Veículo não encontrado" });
      return res.json({ sucesso: true, dados: veiculo });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao buscar veículo" });
    }
  },

  async criar(req, res) {
    try {
      const { modelo, placa, tipo, capacidade } = req.body;
      if (!modelo || !placa || !tipo || !capacidade)
        return res
          .status(400)
          .json({
            sucesso: false,
            mensagem: "Todos os campos são obrigatórios",
          });

      const existe = await Veiculo.findByPlaca(placa);
      if (existe)
        return res
          .status(409)
          .json({ sucesso: false, mensagem: "Placa já cadastrada" });

      const dados = await Veiculo.create({ modelo, placa, tipo, capacidade });
      return res
        .status(201)
        .json({ sucesso: true, mensagem: "Veículo criado com sucesso", dados });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao criar veículo" });
    }
  },

  async atualizar(req, res) {
    try {
      const { modelo, placa, tipo, capacidade, ativo } = req.body;
      const veiculo = await Veiculo.findById(req.params.id);
      if (!veiculo)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Veículo não encontrado" });

      const dados = await Veiculo.update(req.params.id, {
        modelo,
        placa,
        tipo,
        capacidade,
        ativo,
      });
      return res.json({
        sucesso: true,
        mensagem: "Veículo atualizado com sucesso",
        dados,
      });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao atualizar veículo" });
    }
  },

  async excluir(req, res) {
    try {
      const excluido = await Veiculo.delete(req.params.id);
      if (!excluido)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Veículo não encontrado" });
      return res.json({
        sucesso: true,
        mensagem: "Veículo excluído com sucesso",
      });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao excluir veículo" });
    }
  },
};

module.exports = veiculoController;