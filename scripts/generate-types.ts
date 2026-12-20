import { spawn } from "node:child_process";
import { once } from "node:events";
import { access } from "node:fs/promises";
import path from "node:path";

import { createBuilder } from "@content-collections/core";

const CF_TYPES_PATH = path.resolve(".cloudflare/types/index.d.ts");

const CONTENT_TYPES_PATH = path.resolve(
  ".content-collections/generated/index.d.ts"
);

const CONTENT_CONFIG_PATH = path.resolve("content-collections.ts");

const CF_BIN = path.resolve(
  "node_modules/.bin",
  process.platform === "win32" ? "cf.cmd" : "cf"
);

const ifMissing = process.argv.includes("--if-missing");

const fileExists = async (filePath: string) => {
  try {
    await access(filePath);

    return true;
  } catch {
    return false;
  }
};

const runCloudflareTypegen = async () => {
  const child = spawn(CF_BIN, ["workers", "types"], { stdio: "inherit" });

  await once(child, "exit");

  if (child.exitCode !== 0) {
    throw new Error(
      `cf workers types exited with code ${String(child.exitCode)}`
    );
  }
};

const generateCloudflareTypes = async () => {
  if (ifMissing && (await fileExists(CF_TYPES_PATH))) {
    return;
  }

  await runCloudflareTypegen();
};

const generateContentTypes = async () => {
  if (ifMissing && (await fileExists(CONTENT_TYPES_PATH))) {
    return;
  }

  const builder = await createBuilder(CONTENT_CONFIG_PATH);

  await builder.build();
};

await Promise.all([generateCloudflareTypes(), generateContentTypes()]);
