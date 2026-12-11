// Responsabilidade: login, logout e refresh de token

const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const Usuario = require("../models/Usuario");
const TentativaLogin = require("../models/TentativaLogin");

const authController = {
  // POST /api/auth/login
  async login(req, res) {
    const { email, senha } = req.body;
    const ip = req.ip || req.connection.remoteAddress;

    try {
      // ── 1. Validar campos obrigatórios ──────────────────
      if (!email || !senha) {
        return res.status(400).json({
          sucesso: false,
          mensagem: "Email e senha são obrigatórios",
        });
      }

      // ── 2. Buscar usuário no banco ───────────────────────
      const usuario = await Usuario.findByEmail(email);

      // ── 3. Verificar se usuário existe ───────────────────
      // Atenção: não dizemos "usuário não existe" por segurança
      // Isso evita que atacantes descubram emails válidos
      if (!usuario) {
        await TentativaLogin.registrar({
          email,
          ip_address: ip,
          sucesso: false,
        });
        return res.status(401).json({
          sucesso: false,
          mensagem: "Credenciais inválidas",
        });
      }

      // ── 4. Verificar se conta está ativa ─────────────────
      if (!usuario.ativo) {
        return res.status(403).json({
          sucesso: false,
          mensagem: "Conta desativada. Contacte o administrador.",
        });
      }

      // ── 5. Verificar bloqueio por tentativas (RF015) ─────
      if (
        usuario.bloqueado_ate &&
        new Date(usuario.bloqueado_ate) > new Date()
      ) {
        const minutos = Math.ceil(
          (new Date(usuario.bloqueado_ate) - new Date()) / 60000,
        );
        return res.status(429).json({
          sucesso: false,
          mensagem: `Conta bloqueada. Tente novamente em ${minutos} minuto(s).`,
        });
      }

      // ── 6. Verificar senha com bcrypt ────────────────────
      const senhaCorreta = await bcrypt.compare(senha, usuario.senha_hash);

      if (!senhaCorreta) {
        // Registrar tentativa falha
        await TentativaLogin.registrar({
          email,
          ip_address: ip,
          sucesso: false,
        });

        // Incrementar contador e possivelmente bloquear
        const resultado = await Usuario.incrementarTentativas(email);
        const maxTentativas = parseInt(process.env.MAX_LOGIN_ATTEMPTS) || 5;
        const tentativasRestantes = maxTentativas - resultado.tentativas;

        if (tentativasRestantes <= 0) {
          return res.status(429).json({
            sucesso: false,
            mensagem:
              "Conta bloqueada por 30 minutos após múltiplas tentativas inválidas.",
          });
        }

        return res.status(401).json({
          sucesso: false,
          mensagem: `Credenciais inválidas. ${tentativasRestantes} tentativa(s) restante(s).`,
        });
      }

      // ── 7. Login bem-sucedido — resetar tentativas ───────
      await Usuario.resetarTentativas(email);
      await TentativaLogin.registrar({ email, ip_address: ip, sucesso: true });

      // ── 8. Gerar token JWT ───────────────────────────────
      const payload = {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.email,
        perfil: usuario.perfil,
      };

      const token = jwt.sign(payload, process.env.JWT_SECRET, {
        expiresIn: process.env.JWT_EXPIRES_IN || "8h",
      });

      // ── 9. Retornar token e dados do usuário ─────────────
      return res.status(200).json({
        sucesso: true,
        mensagem: "Login realizado com sucesso",
        dados: {
          token,
          usuario: {
            id: usuario.id,
            nome: usuario.nome,
            email: usuario.email,
            perfil: usuario.perfil,
          },
        },
      });
    } catch (erro) {
      console.error("Erro no login:", erro);
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro interno no servidor",
      });
    }
  },

  // GET /api/auth/me — retorna dados do usuário logado
  async me(req, res) {
    try {
      const usuario = await Usuario.findById(req.usuario.id);

      if (!usuario) {
        return res.status(404).json({
          sucesso: false,
          mensagem: "Usuário não encontrado",
        });
      }

      return res.status(200).json({
        sucesso: true,
        dados: usuario,
      });
    } catch (erro) {
      return res.status(500).json({
        sucesso: false,
        mensagem: "Erro ao buscar dados do usuário",
      });
    }
  },

  // POST /api/auth/logout
  async logout(req, res) {
    // Com JWT stateless, o logout é feito no frontend
    // removendo o token do localStorage
    return res.status(200).json({
      sucesso: true,
      mensagem: "Logout realizado com sucesso",
    });
  },
};

module.exports = authController;