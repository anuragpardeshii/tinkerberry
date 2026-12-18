import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync, mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import path from "node:path";
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const env = { ...process.env };
if (existsSync(path.join(root, ".env"))) {
  for (const line of readFileSync(path.join(root, ".env"), "utf8").split(
    "\n",
  )) {
    const m = line.match(/^([A-Z_][A-Z_0-9]*)=(.*)$/);
    if (m && !Object.hasOwn(process.env, m[1]))
      env[m[1]] = m[2].trim().replace(/^(["'])(.*)\1$/, "$2");
  }
}
const port = env.WEB_PORT || "5174";
Object.assign(env, {
  DEMO_MODE: env.DEMO_MODE || "true",
  SEED_CATALOG: env.SEED_CATALOG || "true",
  APP_ORIGIN:
    env.APP_ORIGIN ||
    `http://127.0.0.1:${port},http://localhost:${port},http://127.0.0.1:8080,http://localhost:8080`,
  GOMODCACHE: env.GOMODCACHE || "/tmp/tinkerberry-go-mod",
  GOCACHE: env.GOCACHE || "/tmp/tinkerberry-go-build",
});
function run(cmd, args, cwd = root) {
  const r = spawnSync(cmd, args, { cwd, env, stdio: "inherit" });
  if (r.status !== 0) process.exit(r.status || 1);
}
if (!existsSync(path.join(root, "web/node_modules")))
  run("npm", ["ci", "--prefix", "web"]);
run("docker", [
  "compose",
  "-p",
  "tinkerberry",
  "up",
  "-d",
  "mongo",
  "mongo-init",
]);
run("docker", ["compose", "-p", "tinkerberry", "wait", "mongo-init"]);
mkdirSync(path.join(root, "server/bin"), { recursive: true });
run(
  "go",
  ["build", "-o", "bin/tinkerberry", "./cmd/api"],
  path.join(root, "server"),
);
const children = [
  spawn("./bin/tinkerberry", [], {
    cwd: path.join(root, "server"),
    env,
    stdio: "inherit",
  }),
  spawn(
    process.execPath,
    ["node_modules/vite/bin/vite.js", "--host", "127.0.0.1", "--port", port],
    { cwd: path.join(root, "web"), env, stdio: "inherit" },
  ),
];
let stopping = false;
function stop(code = 0) {
  if (stopping) return;
  stopping = true;
  children.forEach((p) => p.kill("SIGTERM"));
  setTimeout(() => process.exit(code), 800).unref();
}
for (const p of children) {
  p.on("error", (e) => {
    console.error(e.message);
    stop(1);
  });
  p.on("exit", (code) => {
    if (!stopping) stop(code || 0);
  });
}
process.on("SIGINT", () => stop());
process.on("SIGTERM", () => stop());
console.log(
  `\nTinkerberry: http://127.0.0.1:${port}\nStudio: http://127.0.0.1:${port}/admin\nCtrl+C stops the app. MongoDB data persists in the Docker volume.\n`,
);
