const { run, get, all } = require("../config/db");

function listTicketsByUser(userId, options = {}) {
  const { status, search } = options;
  const filters = ["user_id = ?"];
  const params = [userId];

  if (status) {
    filters.push("status = ?");
    params.push(status);
  }

  if (search) {
    filters.push("(LOWER(title) LIKE LOWER(?) OR LOWER(description) LIKE LOWER(?))");
    const searchTerm = `%${search}%`;
    params.push(searchTerm, searchTerm);
  }

  return all(
    `SELECT id, title, description, status, user_id, created_at
     FROM tickets
     WHERE ${filters.join(" AND ")}
     ORDER BY created_at DESC`,
    params
  );
}

async function createTicket(title, description, userId) {
  const result = await run(
    "INSERT INTO tickets (title, description, user_id) VALUES (?, ?, ?)",
    [title, description, userId]
  );

  return get(
    `SELECT id, title, description, status, user_id, created_at
     FROM tickets WHERE id = ?`,
    [result.lastID]
  );
}

function findTicketByIdForUser(ticketId, userId) {
  return get(
    `SELECT id, title, description, status, user_id, created_at
     FROM tickets
     WHERE id = ? AND user_id = ?`,
    [ticketId, userId]
  );
}

async function updateTicketStatus(ticketId, status, userId) {
  await run("UPDATE tickets SET status = ? WHERE id = ? AND user_id = ?", [
    status,
    ticketId,
    userId
  ]);

  return findTicketByIdForUser(ticketId, userId);
}

async function countTicketsByUser(userId) {
  const summary = await get(
    `SELECT
      COUNT(*) AS total,
      COALESCE(SUM(CASE WHEN status = 'aberto' THEN 1 ELSE 0 END), 0) AS aberto,
      COALESCE(SUM(CASE WHEN status = 'em_andamento' THEN 1 ELSE 0 END), 0) AS em_andamento,
      COALESCE(SUM(CASE WHEN status = 'resolvido' THEN 1 ELSE 0 END), 0) AS resolvido
     FROM tickets
     WHERE user_id = ?`,
    [userId]
  );

  return {
    total: Number(summary?.total || 0),
    aberto: Number(summary?.aberto || 0),
    em_andamento: Number(summary?.em_andamento || 0),
    resolvido: Number(summary?.resolvido || 0)
  };
}

module.exports = {
  listTicketsByUser,
  createTicket,
  findTicketByIdForUser,
  updateTicketStatus,
  countTicketsByUser
};
