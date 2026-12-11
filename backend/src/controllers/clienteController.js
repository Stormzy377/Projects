const Cliente = require("../models/Cliente");

const clienteController = {
  // GET /api/clientes
  async listar(req, res) {
    try {
      const { busca } = req.query;
      const clientes = await Cliente.findAll({ busca });

      return res.status(200).json({
        sucesso: true,
        dados: clientes,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao listar clientes",
        erro: erro.message,
      });
    }
  },

  // GET /api/clientes/:id
  async buscarPorId(req, res) {
    try {
      const { id } = req.params;
      const cliente = await Cliente.findById(id);

      if (!cliente) {
        return res.status(404).json({
          sucesso: false,
          mensagem: "Cliente não encontrado",
        });
      }

      return res.status(200).json({
        sucesso: true,
        dados: cliente,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao buscar cliente",
      });
    }
  },

  // POST /api/clientes
  async criar(req, res) {
    try {
      const { nome, email, telefone, documento } = req.body;

      // Validação básica (RF004)
      if (!nome || !documento) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "Nome e documento são obrigatórios",
        });
      }

      // Verificar duplicidade (RN001)
      const existe = await Cliente.findByDocumento(documento);
      if (existe) {
        return res.status(409).json({
          sucesso: false,
          mensagem: "Já existe um cliente com este documento",
        });
      }

      const cliente = await Cliente.create({
        nome,
        email,
        telefone,
        documento,
      });

      return res.status(201).json({
        sucesso: true,
        mensagem: "Cliente criado com sucesso",
        dados: cliente,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao criar cliente",
      });
    }
  },

  // PUT /api/clientes/:id
  async atualizar(req, res) {
    try {
      const { id } = req.params;
      const { nome, email, telefone, documento } = req.body;

      const cliente = await Cliente.findById(id);
      if (!cliente) {
        return res.status(404).json({
          sucesso: false,
          mensagem: "Cliente não encontrado",
        });
      }

      const atualizado = await Cliente.update(id, {
        nome,
        email,
        telefone,
        documento,
      });

      return res.status(200).json({
        sucesso: true,
        mensagem: "Cliente atualizado com sucesso",
        dados: atualizado,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao atualizar cliente",
      });
    }
  },

  // DELETE /api/clientes/:id
  async excluir(req, res) {
    try {
      const { id } = req.params;

      const excluido = await Cliente.delete(id);
      if (!excluido) {
        return res.status(404).json({
          sucesso: false,
          mensagem: "Cliente não encontrado",
        });
      }

      return res.status(200).json({
        sucesso: true,
        mensagem: "Cliente excluído com sucesso",
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao excluir cliente",
      });
    }
  },
};

module.exports = clienteController;