import { spawn } from "node:child_process";
import net from "node:net";

const workspaceRoot = process.cwd();

const requestedFrontendPort = Number(process.env.FRONTEND_PORT ?? 5173);
const requestedBackendPort = Number(process.env.BACKEND_PORT ?? 5174);

const backendPort = await findAvailablePort(requestedBackendPort);
const frontendPort = await findAvailablePort(
  requestedFrontendPort === backendPort ? requestedFrontendPort + 1 : requestedFrontendPort,
  new Set([backendPort])
);
const apiProxyTarget = process.env.API_PROXY_TARGET ?? `http://localhost:${backendPort}`;

if (backendPort !== requestedBackendPort) {
  process.stdout.write(`[dev] backend port ${requestedBackendPort} is busy, switched to ${backendPort}\n`);
}

if (frontendPort !== requestedFrontendPort) {
  process.stdout.write(`[dev] frontend port ${requestedFrontendPort} is busy, switched to ${frontendPort}\n`);
}

const children = [
  run("backend", ["npm", "--prefix", "backend", "run", "dev"], {
    ...process.env,
    PORT: String(backendPort),
    BACKEND_PORT: String(backendPort)
  }),
  run("web", ["npm", "--prefix", "web", "run", "dev", "--", "--port", String(frontendPort)], {
    ...process.env,
    FRONTEND_PORT: String(frontendPort),
    BACKEND_PORT: String(backendPort),
    API_PROXY_TARGET: apiProxyTarget
  })
];

let shuttingDown = false;

for (const signal of ["SIGINT", "SIGTERM"]) {
  process.on(signal, () => stopAll(0));
}

Promise.all(children.map(waitForExit)).then((codes) => {
  const exitCode = codes.find((code) => code !== 0) ?? 0;
  stopAll(exitCode);
});

function run(name, commandParts, env) {
  const child = spawn(resolveCommand(commandParts), resolveArgs(commandParts), {
    cwd: workspaceRoot,
    env,
    stdio: ["inherit", "pipe", "pipe"]
  });

  child.stdout.on("data", (chunk) => {
    process.stdout.write(prefix(name, chunk));
  });

  child.stderr.on("data", (chunk) => {
    process.stderr.write(prefix(name, chunk));
  });

  child.on("error", (error) => {
    process.stderr.write(`[${name}] ${error.message}\n`);
  });

  return child;
}

function resolveCommand(commandParts) {
  return process.platform === "win32" ? "cmd.exe" : commandParts[0];
}

function resolveArgs(commandParts) {
  if (process.platform === "win32") {
    return ["/d", "/s", "/c", quoteForCmd(commandParts)];
  }
  return commandParts.slice(1);
}

function quoteForCmd(commandParts) {
  return commandParts
    .map((part) => (/[\s"]/u.test(part) ? `"${part.replace(/"/g, '\\"')}"` : part))
    .join(" ");
}

function prefix(name, chunk) {
  return chunk
    .toString()
    .split(/\r?\n/)
    .filter((line, index, lines) => line.length > 0 || index < lines.length - 1)
    .map((line) => `[${name}] ${line}\n`)
    .join("");
}

function waitForExit(child) {
  return new Promise((resolve) => {
    child.on("exit", (code) => resolve(code ?? 0));
  });
}

function stopAll(code) {
  if (shuttingDown) return;
  shuttingDown = true;

  for (const child of children) {
    if (!child.killed) child.kill();
  }

  setTimeout(() => process.exit(code), 100);
}

async function findAvailablePort(startPort, reserved = new Set()) {
  let port = startPort;
  while (reserved.has(port) || !(await canListen(port))) {
    port += 1;
  }
  return port;
}

function canListen(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once("error", () => {
      resolve(false);
    });

    server.once("listening", () => {
      server.close(() => resolve(true));
    });

    server.listen(port, "127.0.0.1");
  });
}
