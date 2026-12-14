import "dotenv/config";
import { app, closeApplication, logger } from "./app.js";

const port = Number(process.env.PORT || 4000);

const server = app.listen(port, "0.0.0.0", () => {
  logger.info({ port }, "StreamSphere API started");
});

async function shutdown(signal) {
  logger.info({ signal }, "Shutting down StreamSphere API");

  server.close(async () => {
    await closeApplication();
    process.exit(0);
  });

  setTimeout(() => process.exit(1), 10000).unref();
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));