import { spawn } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const isWindows = process.platform === "win32";

function launch(name, cwd) {
  const proc = isWindows
    ? spawn("cmd.exe", ["/c", "npm", "run", "dev"], {
        cwd,
        stdio: ["inherit", "pipe", "pipe"]
      })
    : spawn("npm", ["run", "dev"], {
        cwd,
        stdio: ["inherit", "pipe", "pipe"]
      });

  proc.stdout.on("data", (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.log(`[${name}] ${line}`);
    }
  });

  proc.stderr.on("data", (chunk) => {
    for (const line of chunk.toString().split(/\r?\n/)) {
      if (line) console.error(`[${name}] ${line}`);
    }
  });

  proc.on("exit", (code) => {
    console.log(`[${name}] exited with code ${code ?? 0}`);
  });

  return proc;
}

const backend = launch("BACKEND", path.join(__dirname, "backend"));
const frontend = launch("FRONTEND", path.join(__dirname, "frontend"));

function shutdown() {
  backend.kill("SIGTERM");
  frontend.kill("SIGTERM");
  process.exit(0);
}

process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);
