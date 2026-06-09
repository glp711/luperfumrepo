import { buildApp } from "./app.js";
import { getEnv } from "./lib/env.js";

const app = buildApp();
const env = getEnv();

await app.listen({ port: env.PORT, host: "0.0.0.0" });
