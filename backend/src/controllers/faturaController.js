const Fatura = require("../models/Fatura");
const pdfGenerator = require("../utils/pdfGenerator");
const path = require("path");
const fs = require("fs");

const faturaController = {
  async listar(req, res) {
    try {
      const { cliente_id, data_inicio, data_fim } = req.query;
      const dados = await Fatura.findAll({ cliente_id, data_inicio, data_fim });
      return res.json({ sucesso: true, dados });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao listar faturas",
      });
    }
  },

  async buscarPorId(req, res) {
    try {
      const fatura = await Fatura.findById(req.params.id);
      if (!fatura)
        return res.status(404).json({
          sucesso: false,
          mensagem: "Fatura não encontrada",
        });
      const bilhetes = await Fatura.findBilhetes(req.params.id);
      return res.json({ sucesso: true, dados: { ...fatura, bilhetes } });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao buscar fatura",
      });
    }
  },

  async emitir(req, res) {
    try {
      const { cliente_id, reserva_ids, total } = req.body;

      if (!cliente_id || !reserva_ids?.length || !total)
        return res.status(400).json({
          sucesso: false,
          mensagem: "Cliente, reservas e total são obrigatórios",
        });

      const fatura = await Fatura.emitir(
        cliente_id,
        reserva_ids,
        req.usuario.id,
        total,
      );

      return res.status(201).json({
        sucesso: true,
        mensagem: "Fatura emitida com sucesso",
        dados: fatura,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: erro.message,
      });
    }
  },

  // GET /api/faturas/:id/pdf
  async gerarPdf(req, res) {
    try {
      const fatura = await Fatura.findById(req.params.id);
      if (!fatura)
        return res.status(404).json({
          sucesso: false,
          mensagem: "Fatura não encontrada",
        });

      const bilhetes = await Fatura.findBilhetes(req.params.id);

      // Gerar PDF
      const { nomeArquivo, caminho } = await pdfGenerator.gerarFatura(
        fatura,
        bilhetes,
      );

      // Salvar caminho na fatura
      await Fatura.atualizarPdf(req.params.id, caminho);

      // Retornar URL para download
      return res.json({
        sucesso: true,
        mensagem: "PDF gerado com sucesso",
        dados: {
          url: `${req.protocol}://${req.get("host")}${caminho}`,
          nome: nomeArquivo,
        },
      });
    } catch (erro) {
      console.error("Erro ao gerar PDF:", erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao gerar PDF",
      });
    }
  },

  async cancelar(req, res) {
    try {
      await Fatura.cancelar(req.params.id);
      return res.json({
        sucesso: true,
        mensagem: "Fatura cancelada com sucesso",
      });
    } catch {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao cancelar fatura",
      });
    }
  },
};

module.exports = faturaController;