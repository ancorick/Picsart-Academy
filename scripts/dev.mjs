// The service (backend/) and the site (frontend/, Vite) together:   npm run dev
// What is added goes to Vite:   npm run dev -- --port 5174      The service's port: PORT (or backend/.env), 3001.
// Ctrl+C ends both; when one of them ends or cannot start, the other is stopped too.
import { spawn, spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { join, resolve } from "node:path";

const root = resolve(import.meta.dirname, "..");
const windows = process.platform === "win32";
const colours = process.stdout.isTTY && !process.env.NO_COLOR;

const parts = [
  {
    name: "backend",
    colour: 36,
    needs: "node_modules/express",
    args: ["--env-file-if-exists=.env", "--watch", "server.ts"],
  },
  {
    name: "frontend",
    colour: 35,
    needs: "node_modules/vite/bin/vite.js",
    args: ["node_modules/vite/bin/vite.js", "--host", ...process.argv.slice(2)],
  },
];

const say = (part, line) => {
  const label = `${part.name.padEnd(8)} |`;
  console.log(`${colours ? `\x1b[${part.colour}m${label}\x1b[0m` : label} ${line}`);
};

const missing = parts.filter(part => !existsSync(join(root, part.name, part.needs))).map(part => part.name);
if (missing.length) {
  console.error(`Not installed yet: ${missing.map(name => `${name}/node_modules`).join(", ")}.`);
  console.error(`Run once:   ${missing.length > 1 ? "npm run setup" : `npm --prefix ${missing[0]} install`}`);
  process.exit(1);
}

let ending = false;

/** The process with those it started itself: `node --watch` runs the service in a process of its own. */
function stop(part) {
  const { child } = part;
  if (part.gone) return;
  if (windows) spawnSync("taskkill", ["/pid", String(child.pid), "/t", "/f"], { stdio: "ignore" });
  else child.kill("SIGTERM");
}

function end(code) {
  if (ending) return;
  ending = true;
  process.exitCode = code;
  parts.forEach(stop);
  // (one that does not listen; not kept waiting for when all are gone)
  setTimeout(() => {
    for (const part of parts) if (!part.gone) part.child.kill("SIGKILL");
  }, 5000).unref();
}

function start(part) {
  const child = spawn(process.execPath, part.args, {
    cwd: join(root, part.name),
    env: { ...process.env, ...(colours && { FORCE_COLOR: "1" }) },
    stdio: ["ignore", "pipe", "pipe"],
  });
  part.child = child;
  for (const stream of [child.stdout, child.stderr]) {
    let rest = "";
    stream.setEncoding("utf8");
    stream.on("data", text => {
      const lines = (rest + text).split(/\r?\n/);
      rest = lines.pop();
      for (const line of lines) {
        if (line.trim()) say(part, line);
        heard(part, line);
      }
    });
    stream.on("end", () => rest.trim() && say(part, rest));
  }
  child.on("error", error => {
    part.gone = true;
    say(part, `could not start: ${error.message}`);
    end(1);
  });
  child.on("exit", (code, signal) => {
    part.gone = true;
    if (!ending) say(part, `ended (${signal ?? `code ${code}`}), the other is stopped too`);
    end(code || 1);
  });
}

// `node --watch` does not end when the service falls, it waits for a file to change. Right for a mistake made while working;
// but a service that never came up (the port is taken, say) is a failed start.
function heard(part, line) {
  if (part.name !== "backend" || part.up || ending) return;
  if (/https?:\/\/localhost:\d+/.test(line)) part.up = true;
  else if (/^\W*(\[\d+m)?Failed running/.test(line)) {
    say(part, "did not start (the reason is above), the site is stopped too");
    end(1);
  }
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) process.on(signal, () => end(0));
// (whatever else ends this script, nothing is left running)
process.on("exit", () => !ending && parts.forEach(part => part.child && stop(part)));

if (process.env.PORT && process.env.PORT !== "3001")
  console.log(`The page asks for the service at port 3001. For this one open it once with ?backend=http://localhost:${process.env.PORT}`);
parts.forEach(start);
