const { run, get } = require("../config/db");

async function createUser(name, email, passwordHash) {
  const result = await run(
    "INSERT INTO users (name, email, password_hash) VALUES (?, ?, ?)",
    [name, email, passwordHash]
  );

  return get("SELECT id, name, email, created_at FROM users WHERE id = ?", [
    result.lastID
  ]);
}

function findByEmail(email) {
  return get("SELECT * FROM users WHERE email = ?", [email]);
}

function findSafeById(id) {
  return get("SELECT id, name, email, created_at FROM users WHERE id = ?", [id]);
}

module.exports = {
  createUser,
  findByEmail,
  findSafeById
};
