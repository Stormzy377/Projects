// Responsabilidade: verificar se o JWT é válido

const jwt = require("jsonwebtoken");

function authMiddleware(req, res, next) {
  // Pega o token do header Authorization
  const authHeader = req.headers["authorization"];
  const token = authHeader && authHeader.split(" ")[1]; // "Bearer TOKEN"

  if (!token) {
    return res.status(401).json({
      sucesso: false,
      mensagem: "Acesso negado. Token não fornecido.",
    });
  }

  try {
    // Verifica e decodifica o token
    const payload = jwt.verify(token, process.env.JWT_SECRET);

    // Adiciona os dados do usuário na requisição
    req.usuario = payload;

    next(); // passa para o controller
  } catch (erro) {
    return res.status(403).json({
      sucesso: false,
      mensagem: "Token inválido ou expirado.",
    });
  }
}

module.exports = authMiddleware;