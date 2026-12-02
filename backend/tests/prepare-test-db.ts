import { $ } from "bun";

import { setTestEnvironment } from "./test-env.ts";

setTestEnvironment();

await $`bun run db:generate`;
await $`bun run db:migrate`;
