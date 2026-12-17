import { spawn, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import net from "node:net";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("../", import.meta.url));
const serverDir = path.join(root, "server");
const clientDir = path.join(root, "client");
const children = new Set();
const openBrowser = !process.argv.includes("--no-open");
let stopping = false;

function cleanup() {
  for (const child of children) {
    if (!child.pid || child.exitCode !== null || child.signalCode !== null) continue;
    if (process.platform === "win32") {
      spawnSync("taskkill.exe", ["/PID", String(child.pid), "/T", "/F"], { windowsHide: true, stdio: "ignore" });
    } else child.kill("SIGTERM");
  }
}

function stop(error) {
  if (stopping) return;
  stopping = true;
  process.stdin.pause();
  console.log(error ? `\n[Jacob] ${error.message}` : "\n[Jacob] Menghentikan frontend dan backend...");
  process.exitCode = error ? 1 : 0;
  cleanup();
}

for (const signal of ["SIGINT", "SIGTERM", "SIGHUP", "SIGBREAK"]) {
  if (process.platform !== "win32" && signal === "SIGBREAK") continue;
  process.once(signal, () => stop());
}
process.once("exit", cleanup);

function launch(command, args, cwd, env = {}) {
  const child = spawn(command, args, { cwd, env: { ...process.env, ...env }, windowsHide: true, stdio: ["ignore", "pipe", "pipe"] });
  children.add(child);
  child.stdout.pipe(process.stdout);
  child.stderr.pipe(process.stderr);
  child.once("exit", () => children.delete(child));
  return child;
}

function complete(child, message) {
  return new Promise((resolve, reject) => {
    child.once("error", error => reject(new Error(`${message}: ${error.message}`)));
    child.once("exit", code => code === 0 ? resolve() : reject(new Error(message)));
  });
}

async function dependencies(directory, entry) {
  if (existsSync(path.join(directory, entry))) return;
  console.log(`[Jacob] Menyiapkan dependency ${path.basename(directory)}...`);
  const child = process.platform === "win32"
    ? launch(process.env.ComSpec || "cmd.exe", ["/d", "/s", "/c", "npm install"], directory)
    : launch("npm", ["install"], directory);
  await complete(child, `Dependency ${path.basename(directory)} gagal dipasang. Pastikan npm tersedia dan koneksi internet aktif.`);
}

async function available(port, label) {
  const message = `Port ${port} untuk ${label} sedang dipakai. Tutup launcher/server sebelumnya, lalu jalankan run.bat lagi.`;
  // A TCP connection also detects IPv6 wildcard listeners on Windows.
  await new Promise((resolve, reject) => {
    const socket = net.createConnection({ host: "127.0.0.1", port });
    socket.setTimeout(1000);
    socket.once("connect", () => { socket.destroy(); reject(new Error(message)); });
    socket.once("error", error => {
      socket.destroy();
      if (error.code === "ECONNREFUSED") resolve();
      else reject(new Error(`Port ${port} belum bisa diperiksa: ${error.message}`));
    });
    socket.once("timeout", () => { socket.destroy(); reject(new Error(`Pemeriksaan port ${port} tidak merespons.`)); });
  });
  await new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.once("error", () => reject(new Error(message)));
    probe.listen(port, "127.0.0.1", () => probe.close(resolve));
  });
}

async function ready(url, expectedStatus) {
  const deadline = Date.now() + 20000;
  while (!stopping && Date.now() < deadline) {
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(1000) });
      await response.body?.cancel();
      if (response.status === expectedStatus) return;
    } catch { /* The owned development process may still be starting. */ }
    await new Promise(resolve => setTimeout(resolve, 200));
  }
  throw new Error(`Layanan belum siap di ${url}. Periksa log di atas.`);
}

function monitor(child, label) {
  child.once("error", error => stop(new Error(`${label} gagal dijalankan: ${error.message}`)));
  child.once("exit", () => { if (!stopping) stop(new Error(`${label} berhenti. Frontend dan backend lainnya ikut dihentikan.`)); });
}

async function main() {
  const [major, minor] = process.versions.node.split(".").map(Number);
  if (!(major === 20 && minor >= 19 || major === 22 && minor >= 12 || major > 22)) throw new Error("Gunakan Node.js 20.19, atau Node.js 22.12 ke atas agar Vite dapat berjalan.");
  for (const directory of [serverDir, clientDir]) {
    if (!existsSync(path.join(directory, "package.json"))) throw new Error(`Folder ${path.basename(directory)} tidak lengkap. Simpan run.bat dan scripts di folder utama proyek.`);
  }
  if (!existsSync(path.join(serverDir, ".env"))) throw new Error("File server/.env belum tersedia. Siapkan koneksi PostgreSQL terlebih dahulu sesuai README.");
  await dependencies(serverDir, "node_modules/express/package.json");
  await dependencies(clientDir, "node_modules/vite/bin/vite.js");
  if (stopping) return;

  const requireServer = createRequire(path.join(serverDir, "package.json"));
  const config = requireServer("dotenv").parse(readFileSync(path.join(serverDir, ".env")));
  const portValue = process.env.PORT || config.PORT || "5000";
  const serverPort = Number(portValue);
  if (!/^\d+$/.test(portValue) || !Number.isInteger(serverPort) || serverPort < 1 || serverPort > 65535 || serverPort === 5173) throw new Error("PORT backend di server/.env harus berupa angka 1–65535 selain 5173.");
  await available(serverPort, "backend");
  await available(5173, "frontend");
  console.log("[Jacob] Memeriksa database dan migrasi...");
  await complete(launch(process.execPath, ["migrate.js"], serverDir), "Database belum siap. Pastikan PostgreSQL aktif dan konfigurasi server/.env benar.");
  if (stopping) return;

  console.log(`[Jacob] Menjalankan backend di http://127.0.0.1:${serverPort}`);
  monitor(launch(process.execPath, ["--watch", "--watch-preserve-output", "server.js"], serverDir, { PORT: String(serverPort) }), "Backend");
  await ready(`http://127.0.0.1:${serverPort}/api/admin/me`, 401);
  if (stopping) return;
  const args = [path.join(clientDir, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", "5173", "--strictPort", "--clearScreen", "false"];
  if (openBrowser) args.push("--open");
  monitor(launch(process.execPath, args, clientDir, { JACOB_API_TARGET: `http://127.0.0.1:${serverPort}` }), "Frontend");
  await ready("http://127.0.0.1:5173/", 200);
  if (!stopping) {
    console.log("\n[Jacob] Website siap: http://127.0.0.1:5173\n[Jacob] Biarkan jendela ini terbuka. Tekan Enter atau Ctrl+C untuk menghentikan keduanya.\n");
    process.stdin.resume();
    process.stdin.once("data", () => stop());
  }
}

main().catch(stop);
