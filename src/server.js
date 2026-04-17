const app = require("./app");
const { initDb } = require("./config/db");

const PORT = process.env.PORT || 3000;

async function start() {
  try {
    await initDb();
    app.listen(PORT, () => {
      // eslint-disable-next-line no-console
      console.log(`Servidor rodando em http://localhost:${PORT}`);
    });
  } catch (error) {
    // eslint-disable-next-line no-console
    console.error("Erro ao iniciar aplicação:", error);
    process.exit(1);
  }
}

start();
