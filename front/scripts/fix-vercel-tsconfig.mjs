import { mkdir, writeFile } from "node:fs/promises";
import { existsSync } from "node:fs";
import { join } from "node:path";

const projectRoot = process.cwd();
const nodeModulesTsconfig = join(projectRoot, "node_modules", "tsconfig.json");

async function ensureNodeModulesTsconfig() {
  if (existsSync(nodeModulesTsconfig)) {
    return;
  }

  await mkdir(join(projectRoot, "node_modules"), { recursive: true });
  await writeFile(
    nodeModulesTsconfig,
    '{\n  "compilerOptions": {\n    "skipLibCheck": true\n  }\n}\n',
    "utf8",
  );
}

ensureNodeModulesTsconfig().catch((error) => {
  console.error("Failed to create node_modules/tsconfig.json:", error);
  process.exitCode = 1;
});
