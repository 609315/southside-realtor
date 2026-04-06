import { config } from "./config.js";
import { createApp } from "./app.js";

if (!config.databaseUrl) {
  console.error("DATABASE_URL is required");
  process.exit(1);
}

const app = createApp();
app.listen(config.port, () => {
  console.log(`Southside API listening on ${config.port}`);
});
