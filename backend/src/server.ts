import { createApp } from "./app";
import { loadEnv } from "./config/env";
import { connectDatabase } from "./db/connect";
import { logger } from "./utils/logger";

const env = loadEnv();

// Fail fast: never accept requests without a database.
await connectDatabase(env.MONGODB_URI).catch((error: unknown) => {
  logger.fatal(
    { reason: error instanceof Error ? error.name : "unknown" },
    "Could not connect to MongoDB. Check MONGODB_URI and Atlas > Network Access, or run: npm run dev:local",
  );
  process.exit(1);
});

createApp(env).listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, "Could not start the API");
    process.exit(1);
  }
  logger.info({ port: env.PORT }, "API listening");
});
