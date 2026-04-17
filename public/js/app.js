const authSection = document.getElementById("authSection");
const ticketSection = document.getElementById("ticketSection");
const messageEl = document.getElementById("message");
const ticketListEl = document.getElementById("ticketList");
const userInfoEl = document.getElementById("userInfo");

const countTotalEl = document.getElementById("countTotal");
const countAbertoEl = document.getElementById("countAberto");
const countAndamentoEl = document.getElementById("countAndamento");
const countResolvidoEl = document.getElementById("countResolvido");
const statusFilterEl = document.getElementById("statusFilter");
const searchInputEl = document.getElementById("searchInput");

const loginForm = document.getElementById("loginForm");
const registerForm = document.getElementById("registerForm");
const ticketForm = document.getElementById("ticketForm");
const logoutBtn = document.getElementById("logoutBtn");

const statusLabels = {
  aberto: "Aberto",
  em_andamento: "Em andamento",
  resolvido: "Resolvido"
};

let currentFilter = "todos";
let currentSearch = "";
let searchDebounceTimer = null;

function showMessage(text, isError = true) {
  messageEl.textContent = text || "";
  messageEl.style.color = isError ? "#dc2626" : "#0f766e";
}

function escapeHtml(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

async function request(url, options = {}) {
  const response = await fetch(url, {
    headers: { "Content-Type": "application/json" },
    ...options
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Erro na requisicao.");
  }
  return data;
}

function renderCounters(summary = {}) {
  countTotalEl.textContent = summary.total || 0;
  countAbertoEl.textContent = summary.aberto || 0;
  countAndamentoEl.textContent = summary.em_andamento || 0;
  countResolvidoEl.textContent = summary.resolvido || 0;
}

function getStatusChipClass(status) {
  if (status === "resolvido") return "chip chip-resolvido";
  if (status === "em_andamento") return "chip chip-andamento";
  return "chip chip-aberto";
}

function renderTickets(tickets) {
  ticketListEl.innerHTML = "";

  if (!tickets.length) {
    const li = document.createElement("li");
    li.className = "ticket-empty";
    li.textContent = "Nenhum chamado para o filtro selecionado.";
    ticketListEl.appendChild(li);
    return;
  }

  tickets.forEach((ticket) => {
    const li = document.createElement("li");
    li.className = "ticket-item";

    const safeTitle = escapeHtml(ticket.title);
    const safeDescription = escapeHtml(ticket.description);
    const statusLabel = statusLabels[ticket.status] || ticket.status;

    li.innerHTML = `
      <div class="ticket-top">
        <strong>${safeTitle}</strong>
        <span class="${getStatusChipClass(ticket.status)}">${statusLabel}</span>
      </div>
      <p>${safeDescription}</p>
      <small>Criado em: ${new Date(ticket.created_at).toLocaleString("pt-BR")}</small>
      <div class="ticket-meta">
        <label>
          Alterar status
          <select data-ticket-id="${ticket.id}">
            <option value="aberto" ${
              ticket.status === "aberto" ? "selected" : ""
            }>Aberto</option>
            <option value="em_andamento" ${
              ticket.status === "em_andamento" ? "selected" : ""
            }>Em andamento</option>
            <option value="resolvido" ${
              ticket.status === "resolvido" ? "selected" : ""
            }>Resolvido</option>
          </select>
        </label>
      </div>
    `;

    const select = li.querySelector("select");
    select.addEventListener("change", async (event) => {
      try {
        const status = event.target.value;
        await request(`/api/tickets/${ticket.id}/status`, {
          method: "PATCH",
          body: JSON.stringify({ status })
        });
        await loadTickets();
        showMessage("Status atualizado com sucesso.", false);
      } catch (error) {
        showMessage(error.message);
      }
    });

    ticketListEl.appendChild(li);
  });
}

function buildTicketUrl() {
  const params = new URLSearchParams();
  if (currentFilter !== "todos") {
    params.set("status", currentFilter);
  }
  if (currentSearch) {
    params.set("q", currentSearch);
  }
  const query = params.toString();
  return query ? `/api/tickets?${query}` : "/api/tickets";
}

async function loadTickets() {
  const data = await request(buildTicketUrl());
  renderCounters(data.summary);
  renderTickets(data.tickets);
}

function setLoggedIn(user) {
  authSection.classList.add("hidden");
  ticketSection.classList.remove("hidden");
  userInfoEl.classList.remove("hidden");
  userInfoEl.textContent = `Logado como: ${user.name} (${user.email})`;
}

function setLoggedOut() {
  authSection.classList.remove("hidden");
  ticketSection.classList.add("hidden");
  userInfoEl.classList.add("hidden");
  userInfoEl.textContent = "";
  ticketListEl.innerHTML = "";
  renderCounters();
  currentFilter = "todos";
  currentSearch = "";
  statusFilterEl.value = "todos";
  searchInputEl.value = "";
}

async function bootstrap() {
  try {
    const data = await request("/api/auth/me");
    setLoggedIn(data.user);
    await loadTickets();
  } catch (_error) {
    setLoggedOut();
  }
}

statusFilterEl.addEventListener("change", async (event) => {
  currentFilter = event.target.value;
  try {
    await loadTickets();
  } catch (error) {
    showMessage(error.message);
  }
});

searchInputEl.addEventListener("input", () => {
  currentSearch = searchInputEl.value.trim();

  clearTimeout(searchDebounceTimer);
  searchDebounceTimer = setTimeout(async () => {
    try {
      await loadTickets();
    } catch (error) {
      showMessage(error.message);
    }
  }, 250);
});

loginForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(loginForm);

  try {
    const data = await request("/api/auth/login", {
      method: "POST",
      body: JSON.stringify({
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    loginForm.reset();
    setLoggedIn(data.user);
    await loadTickets();
    showMessage("Login realizado.", false);
  } catch (error) {
    showMessage(error.message);
  }
});

registerForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(registerForm);

  try {
    const data = await request("/api/auth/register", {
      method: "POST",
      body: JSON.stringify({
        name: formData.get("name"),
        email: formData.get("email"),
        password: formData.get("password")
      })
    });

    registerForm.reset();
    setLoggedIn(data.user);
    await loadTickets();
    showMessage("Cadastro realizado.", false);
  } catch (error) {
    showMessage(error.message);
  }
});

ticketForm.addEventListener("submit", async (event) => {
  event.preventDefault();
  const formData = new FormData(ticketForm);

  try {
    await request("/api/tickets", {
      method: "POST",
      body: JSON.stringify({
        title: formData.get("title"),
        description: formData.get("description")
      })
    });

    ticketForm.reset();
    await loadTickets();
    showMessage("Chamado criado com sucesso.", false);
  } catch (error) {
    showMessage(error.message);
  }
});

logoutBtn.addEventListener("click", async () => {
  try {
    await request("/api/auth/logout", { method: "POST" });
    setLoggedOut();
    showMessage("Logout realizado.", false);
  } catch (error) {
    showMessage(error.message);
  }
});

bootstrap();
