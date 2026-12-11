const Reserva = require("../models/Reserva");

const reservaController = {
  async listar(req, res) {
    try {
      const { status, cliente_id, viagem_id } = req.query;
      const dados = await Reserva.findAll({ status, cliente_id, viagem_id });
      return res.json({ sucesso: true, dados });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao listar reservas",
      });
    }
  },

  async buscarPorId(req, res) {
    try {
      const reserva = await Reserva.findById(req.params.id);
      if (!reserva)
        return res.status(404).json({
          sucesso: false,
          mensagem: "Reserva não encontrada",
        });
      return res.json({ sucesso: true, dados: reserva });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao buscar reserva",
      });
    }
  },

  async lugaresViagem(req, res) {
    try {
      const { viagem_id } = req.params;
      const dados = await Reserva.findLugaresPorViagem(viagem_id);
      return res.json({ sucesso: true, dados });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao buscar lugares",
      });
    }
  },

  async criar(req, res) {
    try {
      const { cliente_id, lugar_id } = req.body;

      if (!cliente_id || !lugar_id)
        return res.status(400).json({
          sucesso: false,
          mensagem: "Cliente e lugar são obrigatórios",
        });

      const reserva = await Reserva.criar(cliente_id, lugar_id, req.usuario.id);

      return res.status(201).json({
        sucesso: true,
        mensagem: "Lugar reservado com sucesso",
        dados: reserva,
      });
    } catch (erro) {
      const status = erro.message.includes("reservado") ? 409 : 500;
      return res.status(status).json({
        sucesso: false,
        mensagem: erro.message,
      });
    }
  },

  async cancelar(req, res) {
    try {
      await Reserva.cancelar(req.params.id);
      return res.json({
        sucesso: true,
        mensagem: "Reserva cancelada com sucesso",
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: erro.message,
      });
    }
  },
};

module.exports = reservaController;