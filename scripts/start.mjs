import { spawn } from "node:child_process";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const nextBin = require.resolve("next/dist/bin/next");
const port = process.env.PORT || "4179";

if ((process.env.SESSION_SECRET?.trim() ?? "").length < 16) {
  console.error(
    "SESSION_SECRET is missing or shorter than 16 characters. Email sign-in is disabled until you set SESSION_SECRET to a long random string. Anonymous requests still work. On an existing Render service, add SESSION_SECRET under Environment and save so the service redeploys.",
  );
}

const child = spawn(process.execPath, [nextBin, "start", "--hostname", "0.0.0.0", "--port", port], {
  stdio: "inherit",
});

child.on("exit", (code, signal) => {
  if (signal) process.kill(process.pid, signal);
  process.exit(code ?? 1);
});
