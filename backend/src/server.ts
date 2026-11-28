import { createApp } from "./app";
import { loadEnv } from "./config/env";
import { logger } from "./utils/logger";

const env = loadEnv();

createApp(env).listen(env.PORT, (error) => {
  if (error) {
    logger.fatal({ err: error }, "Could not start the API");
    process.exit(1);
  }
  logger.info({ port: env.PORT }, "API listening");
});
