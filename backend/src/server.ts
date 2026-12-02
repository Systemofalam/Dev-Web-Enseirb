import { createApp } from "./app.ts";
import { config } from "./config/index.ts";
import { logger } from "./logger.ts";

const app = createApp({ corsOrigins: config.CORS_ORIGIN });

app.listen(config.PORT, () => {
  logger.info({ port: config.PORT, environment: config.NODE_ENV }, "SeenFlix API listening");
});
