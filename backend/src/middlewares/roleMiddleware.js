// Responsabilidade: verificar se o perfil tem permissão

function roleMiddleware(...perfisPermitidos) {
  return (req, res, next) => {
    const perfilUsuario = req.usuario?.perfil;

    if (!perfisPermitidos.includes(perfilUsuario)) {
      return res.status(403).json({
        sucesso: false,
        mensagem: "Acesso negado. Você não tem permissão para esta ação.",
      });
    }

    next();
  };
}

module.exports = roleMiddleware;