import express from "express";
import { initStore } from "./storage/store";
import v1Routes from "./routes/v1";
import { errorHandler } from "./middleware/errorHandler";
import { requestIdMiddleware } from "./middleware/requestId";
import { requestLoggerMiddleware } from "./middleware/requestLogger";
import { rootLogger } from "./logger";
import { config } from "./config";

async function main() {
  await initStore();

  const app = express();

  app.use(requestIdMiddleware);
  app.use(requestLoggerMiddleware);
  app.use(express.json());

  app.use("/v1", v1Routes);

  app.use(errorHandler);

  app.listen(config.port, () => {
    rootLogger.info("Server listening", { port: config.port });
  });
}

main().catch((err) => {
  rootLogger.error("Fatal error", {
    stack: err instanceof Error ? err.stack : String(err),
  });
  process.exit(1);
});
