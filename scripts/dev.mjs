import { spawn } from "node:child_process";

process.env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS =
  process.env.WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS ??
  "--disable-gpu --disable-gpu-compositing";

const child = spawn("npx", ["tauri", "dev"], {
  stdio: "inherit",
  shell: true,
  env: process.env,
});

child.on("exit", (code) => process.exit(code ?? 0));