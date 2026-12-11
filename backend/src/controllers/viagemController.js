const Viagem = require("../models/Viagem");
const Veiculo = require("../models/Veiculo");

const viagemController = {
  async listar(req, res) {
    try {
      const { data_inicio, data_fim, rota_id } = req.query;
      const dados = await Viagem.findAll({ data_inicio, data_fim, rota_id });
      return res.json({ sucesso: true, dados });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao listar viagens" });
    }
  },

  async buscarPorId(req, res) {
    try {
      const viagem = await Viagem.findById(req.params.id);
      if (!viagem)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Viagem não encontrada" });
      return res.json({ sucesso: true, dados: viagem });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao buscar viagem" });
    }
  },

  async criar(req, res) {
    try {
      const { rota_id, veiculo_id, data_viagem, hora_partida, preco } =
        req.body;

      if (!rota_id || !veiculo_id || !data_viagem || !hora_partida || !preco)
        return res
          .status(400)
          .json({
            sucesso: false,
            mensagem: "Todos os campos são obrigatórios",
          });

      // Buscar capacidade do veículo para criar os lugares
      const veiculo = await Veiculo.findById(veiculo_id);
      if (!veiculo)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Veículo não encontrado" });

      const viagem = await Viagem.create({
        rota_id,
        veiculo_id,
        data_viagem,
        hora_partida,
        preco,
        criado_por: req.usuario.id,
      });

      // Gerar lugares automaticamente (RF005)
      await Viagem.criarLugares(viagem.id, veiculo.capacidade);

      return res.status(201).json({
        sucesso: true,
        mensagem: `Viagem criada com ${veiculo.capacidade} lugares`,
        dados: viagem,
      });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao criar viagem" });
    }
  },

  async atualizar(req, res) {
    try {
      const { rota_id, veiculo_id, data_viagem, hora_partida, preco, status } =
        req.body;
      const dados = await Viagem.update(req.params.id, {
        rota_id,
        veiculo_id,
        data_viagem,
        hora_partida,
        preco,
        status,
      });
      if (!dados)
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Viagem não encontrada" });
      return res.json({
        sucesso: true,
        mensagem: "Viagem atualizada com sucesso",
        dados,
      });
    } catch {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao atualizar viagem" });
    }
  },

  async excluir(req, res) {
    try {
      await Viagem.delete(req.params.id);
      return res.json({
        sucesso: true,
        mensagem: "Viagem excluída com sucesso",
      });
    } catch (erro) {
      const status = erro.message.includes("reservas") ? 400 : 500;
      return res
        .status(status)
        .json({ sucesso: false, mensagem: erro.message });
    }
  },
};

module.exports = viagemController;