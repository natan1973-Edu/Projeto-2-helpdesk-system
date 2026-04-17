const bcrypt = require("bcryptjs");
const { createUser, findByEmail, findSafeById } = require("../models/userModel");

async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res
        .status(400)
        .json({ message: "Nome, email e senha são obrigatórios." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await findByEmail(normalizedEmail);
    if (existing) {
      return res.status(409).json({ message: "Email já cadastrado." });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const user = await createUser(name.trim(), normalizedEmail, passwordHash);
    req.session.userId = user.id;

    return res.status(201).json({ user });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao registrar usuário." });
  }
}

async function login(req, res) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ message: "Email e senha são obrigatórios." });
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const user = await findByEmail(normalizedEmail);
    if (!user) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    const passwordOk = await bcrypt.compare(password, user.password_hash);
    if (!passwordOk) {
      return res.status(401).json({ message: "Credenciais inválidas." });
    }

    req.session.userId = user.id;
    const safeUser = await findSafeById(user.id);
    return res.json({ user: safeUser });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao fazer login." });
  }
}

function logout(req, res) {
  req.session.destroy(() => {
    res.json({ message: "Logout realizado com sucesso." });
  });
}

async function me(req, res) {
  try {
    if (!req.session.userId) {
      return res.status(401).json({ message: "Não autenticado." });
    }

    const user = await findSafeById(req.session.userId);
    if (!user) {
      return res.status(401).json({ message: "Não autenticado." });
    }

    return res.json({ user });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao buscar usuário." });
  }
}

module.exports = {
  register,
  login,
  logout,
  me
};
