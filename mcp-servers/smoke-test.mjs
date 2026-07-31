#!/usr/bin/env node
// Boots each MCP server over stdio and runs a real initialize + tools/list
// handshake. Catches runtime failures (bad ESM imports, SDK misuse, missing
// build output) that `tsc` alone cannot.
//
//   node mcp-servers/smoke-test.mjs            # test all servers
//   node mcp-servers/smoke-test.mjs google-veo # test one
//
// Exits non-zero if any server fails, so it is safe to use in CI.
import { spawn } from "child_process";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const here = path.dirname(fileURLToPath(import.meta.url));
const ALL = ["google-veo", "social-post"];
const targets = process.argv.length > 2 ? process.argv.slice(2) : ALL;

// Dummy values: the handshake never calls the upstream APIs, but the servers
// read these at import time.
const FAKE_ENV = {
  GEMINI_API_KEY: "smoke-test-not-a-real-key",
  METRICOOL_API_TOKEN: "smoke-test",
  METRICOOL_USER_TOKEN: "smoke-test",
};

function testServer(name) {
  return new Promise(resolve => {
    const entry = path.join(here, name, "dist", "index.js");

    if (!fs.existsSync(entry)) {
      console.log(`\n=== ${name} ===`);
      console.log(`FAIL: ${path.relative(process.cwd(), entry)} missing — run: cd mcp-servers/${name} && npm install && npm run build`);
      return resolve(false);
    }

    const child = spawn("node", [entry], {
      stdio: ["pipe", "pipe", "pipe"],
      env: { ...process.env, ...FAKE_ENV },
    });

    let stdout = "";
    let stderr = "";
    child.stdout.on("data", d => { stdout += d.toString(); });
    child.stderr.on("data", d => { stderr += d.toString(); });
    child.on("error", () => {});

    const send = obj => {
      if (!child.killed && child.stdin.writable) child.stdin.write(JSON.stringify(obj) + "\n");
    };

    send({
      jsonrpc: "2.0", id: 1, method: "initialize",
      params: {
        protocolVersion: "2024-11-05",
        capabilities: {},
        clientInfo: { name: "smoke-test", version: "1.0.0" },
      },
    });

    setTimeout(() => {
      send({ jsonrpc: "2.0", method: "notifications/initialized", params: {} });
      send({ jsonrpc: "2.0", id: 2, method: "tools/list", params: {} });
    }, 400);

    setTimeout(() => {
      child.kill();

      const msgs = [];
      for (const line of stdout.split("\n")) {
        const t = line.trim();
        if (t.startsWith("{")) { try { msgs.push(JSON.parse(t)); } catch {} }
      }

      const init = msgs.find(m => m.id === 1);
      const tools = msgs.find(m => m.id === 2);
      const firstStderr = stderr.trim().split("\n").slice(0, 5).join("\n");

      console.log(`\n=== ${name} ===`);

      if (!init?.result) {
        console.log("FAIL: no initialize response");
        if (firstStderr) console.log("stderr:", firstStderr);
        return resolve(false);
      }
      console.log(`initialize  : OK -> ${init.result.serverInfo?.name} ${init.result.serverInfo?.version}`);

      if (!tools?.result?.tools) {
        console.log("FAIL: no tools/list response");
        if (firstStderr) console.log("stderr:", firstStderr);
        return resolve(false);
      }

      const list = tools.result.tools;
      console.log(`tools/list  : OK -> ${list.length} tools`);
      console.log(`tools       : ${list.map(t => t.name).join(", ")}`);

      const noSchema = list.filter(t => !t.inputSchema);
      if (noSchema.length) {
        console.log(`FAIL: missing inputSchema on ${noSchema.map(t => t.name).join(", ")}`);
        return resolve(false);
      }
      console.log("schemas     : all present");
      resolve(true);
    }, 1800);
  });
}

const results = [];
for (const name of targets) results.push([name, await testServer(name)]);

const failed = results.filter(([, ok]) => !ok);
console.log(`\n${"-".repeat(40)}`);
console.log(failed.length ? `FAILED: ${failed.map(([n]) => n).join(", ")}` : `All ${results.length} MCP server(s) healthy.`);
process.exit(failed.length ? 1 : 0);
