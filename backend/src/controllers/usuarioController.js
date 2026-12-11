const bcrypt = require("bcryptjs");
const Usuario = require("../models/Usuario");

const usuarioController = {
  // GET /api/usuarios
  async listar(req, res) {
    try {
      const usuarios = await Usuario.findAll();
      return res.status(200).json({ sucesso: true, dados: usuarios });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao listar usuários" });
    }
  },

  // GET /api/usuarios/:id
  async buscarPorId(req, res) {
    try {
      const usuario = await Usuario.findById(req.params.id);
      if (!usuario) {
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Usuário não encontrado" });
      }
      return res.status(200).json({ sucesso: true, dados: usuario });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao buscar usuário" });
    }
  },

  // POST /api/usuarios
  async criar(req, res) {
    try {
      const { nome, email, senha, perfil } = req.body;

      // Validação
      if (!nome || !email || !senha || !perfil) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "Todos os campos são obrigatórios",
        });
      }

      // Verificar email duplicado (RN001)
      const existe = await Usuario.findByEmail(email);
      if (existe) {
        return res.status(409).json({
          sucesso: false,
          mensagem: "Já existe um usuário com este email",
        });
      }

      // Validar força da senha
      if (senha.length < 6) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "A senha deve ter no mínimo 6 caracteres",
        });
      }

      // Gerar hash da senha (RF014)
      // 10 = salt rounds (custo computacional)
      const senha_hash = await bcrypt.hash(senha, 10);

      const usuario = await Usuario.create({ nome, email, senha_hash, perfil });

      return res.status(201).json({
        sucesso: true,
        mensagem: "Usuário criado com sucesso",
        dados: usuario,
      });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao criar usuário" });
    }
  },

  // PUT /api/usuarios/:id
  // Substitua o método atualizar em src/controllers/usuarioController.js

async atualizar(req, res) {
    try {
        const { id }  = req.params;
        const { nome, email, perfil, ativo, senha } = req.body;

        const usuario = await Usuario.findById(id);
        if (!usuario)
            return res.status(404).json({
                sucesso: false, mensagem: 'Utilizador não encontrado'
            });

        // Se veio nova senha, atualizar o hash
        if (senha && senha.length >= 6) {
            const bcrypt     = require('bcryptjs');
            const senha_hash = await bcrypt.hash(senha, 10);
            await Usuario.updateSenha(id, senha_hash);
        }

        // Atualizar dados principais (se vieram)
        if (nome || email || perfil !== undefined || ativo !== undefined) {
            const atualizado = await Usuario.update(id, {
                nome:   nome   || usuario.nome,
                email:  email  || usuario.email,
                perfil: perfil || usuario.perfil,
                ativo:  ativo  !== undefined ? ativo : usuario.ativo
            });

            return res.json({
                sucesso: true,
                mensagem: 'Utilizador atualizado com sucesso',
                dados: atualizado
            });
        }

        return res.json({
            sucesso: true,
            mensagem: 'Utilizador atualizado com sucesso'
        });

    } catch (erro) {
        return res.status(500).json({
            sucesso: false, mensagem: 'Erro ao atualizar utilizador'
        });
    }
},

  // PUT /api/usuarios/:id/senha
  async alterarSenha(req, res) {
    try {
      const { id } = req.params;
      const { senha_atual, nova_senha } = req.body;
      const usuarioLogado = req.usuario;

      // Só o próprio usuário ou admin pode alterar a senha
      if (
        usuarioLogado.id !== parseInt(id) &&
        usuarioLogado.perfil !== "admin"
      ) {
        return res.status(403).json({
          sucesso: false,
          mensagem: "Sem permissão para alterar esta senha",
        });
      }

      const usuario = await Usuario.findByEmail(usuarioLogado.email);

      // Verificar senha atual
      const senhaCorreta = await bcrypt.compare(
        senha_atual,
        usuario.senha_hash,
      );
      if (!senhaCorreta) {
        return res.status(401).json({
          sucesso: false,
          mensagem: "Senha atual incorreta",
        });
      }

      if (nova_senha.length < 6) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "A nova senha deve ter no mínimo 6 caracteres",
        });
      }

      const nova_hash = await bcrypt.hash(nova_senha, 10);
      await Usuario.update(id, {
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
        ativo: usuario.ativo,
        senha_hash: nova_hash,
      });

      return res.status(200).json({
        sucesso: true,
        mensagem: "Senha alterada com sucesso",
      });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao alterar senha" });
    }
  },

  // DELETE /api/usuarios/:id
  async excluir(req, res) {
    try {
      const { id } = req.params;

      // Impedir que o admin exclua a si mesmo
      if (parseInt(id) === req.usuario.id) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "Você não pode excluir sua própria conta",
        });
      }

      const excluido = await Usuario.delete(id);
      if (!excluido) {
        return res
          .status(404)
          .json({ sucesso: false, mensagem: "Usuário não encontrado" });
      }

      return res.status(200).json({
        sucesso: true,
        mensagem: "Usuário excluído com sucesso",
      });
    } catch (erro) {
      return res
        .status(500)
        .json({ sucesso: false, mensagem: "Erro ao excluir usuário" });
    }
  },
};

module.exports = usuarioController;