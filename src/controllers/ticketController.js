const {
  listTicketsByUser,
  createTicket,
  findTicketByIdForUser,
  updateTicketStatus,
  countTicketsByUser
} = require("../models/ticketModel");

const ALLOWED_STATUS = new Set(["aberto", "em_andamento", "resolvido"]);

async function listTickets(req, res) {
  try {
    const status = req.query.status;
    const search = String(req.query.q || "").trim();
    if (status && !ALLOWED_STATUS.has(status)) {
      return res.status(400).json({
        message: "Status de filtro invalido. Use: aberto, em_andamento ou resolvido."
      });
    }

    const tickets = await listTicketsByUser(req.session.userId, { status, search });
    const summary = await countTicketsByUser(req.session.userId);
    return res.json({
      tickets,
      summary,
      filters: {
        status: status || "todos",
        q: search
      }
    });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao listar chamados." });
  }
}

async function create(req, res) {
  try {
    const { title, description } = req.body;

    if (!title || !description) {
      return res
        .status(400)
        .json({ message: "Título e descrição são obrigatórios." });
    }

    const ticket = await createTicket(
      String(title).trim(),
      String(description).trim(),
      req.session.userId
    );
    return res.status(201).json({ ticket });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao criar chamado." });
  }
}

async function updateStatus(req, res) {
  try {
    const ticketId = Number(req.params.id);
    const { status } = req.body;

    if (!ticketId || Number.isNaN(ticketId)) {
      return res.status(400).json({ message: "ID de chamado inválido." });
    }

    if (!status || !ALLOWED_STATUS.has(status)) {
      return res.status(400).json({
        message: "Status inválido. Use: aberto, em_andamento ou resolvido."
      });
    }

    const existing = await findTicketByIdForUser(ticketId, req.session.userId);
    if (!existing) {
      return res.status(404).json({ message: "Chamado não encontrado." });
    }

    const updated = await updateTicketStatus(ticketId, status, req.session.userId);
    return res.json({ ticket: updated });
  } catch (error) {
    return res.status(500).json({ message: "Erro ao atualizar status." });
  }
}

module.exports = {
  listTickets,
  create,
  updateStatus
};
