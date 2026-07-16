#!/usr/bin/env node
// Rebuilds automations/n8n/torah-curated-pipeline.json with all 100 curated
// scripts embedded inline. Run from the repo root:  node automations/scripts/gen-curated-workflow.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const scriptsDir = path.join(repoRoot, "content", "scripts");
const files = ["001-025", "026-050", "051-075", "076-100"].map(r => path.join(scriptsDir, `torah-scripts-${r}.json`));

let all = [];
for (const f of files) all = all.concat(JSON.parse(fs.readFileSync(f, "utf8")));
all.sort((a, b) => a.id - b.id);

const bank = all.map(s => ({
  id: s.id,
  veo_prompt: s.veo_prompt,
  caption: s.caption,
  hashtags: s.hashtags,
  script: s.script,
  topic: s.topic,
}));

const selectorCode = `// Curated Torah script rotation — advances daily, never repeats until all 100 used.
const BANK = ${JSON.stringify(bank)};

const staticData = $getWorkflowStaticData('global');
if (!Array.isArray(staticData.used)) staticData.used = [];

// Reset the cycle once every script has been posted.
if (staticData.used.length >= BANK.length) staticData.used = [];

const next = BANK.find(s => !staticData.used.includes(s.id));
staticData.used.push(next.id);
staticData.lastPostedId = next.id;
staticData.lastPostedAt = new Date().toISOString();

const cfg = $('Brand Config').item.json;

return [{
  json: {
    ...next,
    hashtagsText: Array.isArray(next.hashtags) ? next.hashtags.join(' ') : '',
    niche: cfg.niche,
    platforms: cfg.platforms,
    brandName: cfg.brandName,
    aspectRatio: cfg.aspectRatio,
    remainingInCycle: BANK.length - staticData.used.length,
  }
}];`;

const workflow = {
  name: "Torah Faceless Shorts — Curated Bank (Metricool MCP)",
  meta: {
    description:
      "Daily faceless short from the 100 curated Torah scripts. Rotates through the bank via workflow static data (never repeats until all 100 are used), renders the curated veo_prompt with Veo, hosts on Drive, and schedules across all platforms via the Metricool MCP. Fully self-contained — no external script fetch. Same credentials as the generate-fresh pipeline, minus the Gemini scripting call.",
  },
  nodes: [
    {
      parameters: { rule: { interval: [{ field: "days", triggerAtHour: 9 }] } },
      id: "node-schedule",
      name: "Daily 09:00",
      type: "n8n-nodes-base.scheduleTrigger",
      typeVersion: 1.2,
      position: [-820, 300],
    },
    {
      parameters: {
        assignments: {
          assignments: [
            { id: "a1", name: "niche", value: "Torah & Ancestral Wisdom", type: "string" },
            { id: "a2", name: "platforms", value: "instagram, tiktok, youtube, facebook, twitter, linkedin, threads", type: "string" },
            { id: "a3", name: "brandName", value: "REPLACE_WITH_YOUR_METRICOOL_BRAND_NAME", type: "string" },
            { id: "a4", name: "aspectRatio", value: "9:16", type: "string" },
          ],
        },
        options: {},
      },
      id: "node-config",
      name: "Brand Config",
      type: "n8n-nodes-base.set",
      typeVersion: 3.4,
      position: [-620, 300],
    },
    {
      parameters: { jsCode: selectorCode },
      id: "node-pick",
      name: "Pick Next Curated Script",
      type: "n8n-nodes-base.code",
      typeVersion: 2,
      position: [-420, 300],
    },
    {
      parameters: {
        method: "POST",
        url: "https://generativelanguage.googleapis.com/v1beta/models/veo-3.0-generate-001:predictLongRunning",
        authentication: "genericCredentialType",
        genericAuthType: "httpHeaderAuth",
        sendBody: true,
        specifyBody: "json",
        jsonBody: '={\n  "instances": [{ "prompt": $json.veo_prompt }],\n  "parameters": { "aspectRatio": $json.aspectRatio }\n}',
        options: {},
      },
      id: "node-veo-start",
      name: "Start Veo Render",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [-220, 300],
      credentials: { httpHeaderAuth: { id: "REPLACE", name: "Gemini x-goog-api-key" } },
    },
    {
      parameters: { amount: 30 },
      id: "node-wait",
      name: "Wait 30s",
      type: "n8n-nodes-base.wait",
      typeVersion: 1.1,
      position: [-20, 300],
      webhookId: "veo-poll-wait-curated",
    },
    {
      parameters: {
        method: "GET",
        url: "=https://generativelanguage.googleapis.com/v1beta/{{ $json.name }}",
        authentication: "genericCredentialType",
        genericAuthType: "httpHeaderAuth",
        options: {},
      },
      id: "node-veo-poll",
      name: "Poll Veo",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [180, 300],
      credentials: { httpHeaderAuth: { id: "REPLACE", name: "Gemini x-goog-api-key" } },
    },
    {
      parameters: {
        conditions: {
          options: { caseSensitive: true, typeValidation: "loose" },
          conditions: [
            { id: "c1", leftValue: "={{ $json.done }}", rightValue: true, operator: { type: "boolean", operation: "true", singleValue: true } },
          ],
          combinator: "and",
        },
        options: {},
      },
      id: "node-if-done",
      name: "Render done?",
      type: "n8n-nodes-base.if",
      typeVersion: 2.2,
      position: [380, 300],
    },
    {
      parameters: {
        method: "GET",
        url: "={{ $json.response.generateVideoResponse.generatedSamples[0].video.uri }}",
        authentication: "genericCredentialType",
        genericAuthType: "httpHeaderAuth",
        options: { response: { response: { responseFormat: "file" } } },
      },
      id: "node-download",
      name: "Download MP4",
      type: "n8n-nodes-base.httpRequest",
      typeVersion: 4.2,
      position: [620, 200],
      credentials: { httpHeaderAuth: { id: "REPLACE", name: "Gemini x-goog-api-key" } },
    },
    {
      parameters: {
        name: "=torah-{{ $('Pick Next Curated Script').item.json.id }}-{{ $('Pick Next Curated Script').item.json.topic }}.mp4",
        driveId: { mode: "list", value: "My Drive" },
        folderId: { mode: "list", value: "REPLACE_WITH_FOLDER_ID" },
        options: {},
      },
      id: "node-drive",
      name: "Upload to Drive",
      type: "n8n-nodes-base.googleDrive",
      typeVersion: 3,
      position: [820, 200],
      credentials: { googleDriveOAuth2Api: { id: "REPLACE", name: "Google Drive account" } },
    },
    {
      parameters: {
        operation: "share",
        fileId: { mode: "id", value: "={{ $json.id }}" },
        permissionsUi: { permissionsValues: { role: "reader", type: "anyone" } },
        options: {},
      },
      id: "node-drive-share",
      name: "Make Public",
      type: "n8n-nodes-base.googleDrive",
      typeVersion: 3,
      position: [1020, 200],
      credentials: { googleDriveOAuth2Api: { id: "REPLACE", name: "Google Drive account" } },
    },
    {
      parameters: {
        promptType: "define",
        text: "=Schedule this video as a post for the Metricool brand named '{{ $('Pick Next Curated Script').item.json.brandName }}' on these platforms: {{ $('Pick Next Curated Script').item.json.platforms }}.\n\nMedia URL (public): https://drive.google.com/uc?export=download&id={{ $('Upload to Drive').item.json.id }}\nCaption: {{ $('Pick Next Curated Script').item.json.caption }}\nHashtags: {{ $('Pick Next Curated Script').item.json.hashtagsText }}\n\nSchedule it for the next best posting time today. Use the Metricool tools to find the brand id and create the scheduled post. Confirm what you scheduled.",
        options: {},
      },
      id: "node-agent",
      name: "Schedule via Metricool MCP",
      type: "@n8n/n8n-nodes-langchain.agent",
      typeVersion: 1.7,
      position: [1260, 200],
    },
    {
      parameters: { modelName: "models/gemini-2.5-flash", options: {} },
      id: "node-chatmodel",
      name: "Gemini Chat Model",
      type: "@n8n/n8n-nodes-langchain.lmChatGoogleGemini",
      typeVersion: 1,
      position: [1180, 420],
      credentials: { googlePalmApi: { id: "REPLACE", name: "Google Gemini (PaLM) Api" } },
    },
    {
      parameters: { endpointUrl: "https://ai.metricool.com/mcp", serverTransport: "httpStreamable", authentication: "none" },
      id: "node-mcp",
      name: "Metricool MCP",
      type: "@n8n/n8n-nodes-langchain.mcpClientTool",
      typeVersion: 1,
      position: [1360, 420],
    },
  ],
  connections: {
    "Daily 09:00": { main: [[{ node: "Brand Config", type: "main", index: 0 }]] },
    "Brand Config": { main: [[{ node: "Pick Next Curated Script", type: "main", index: 0 }]] },
    "Pick Next Curated Script": { main: [[{ node: "Start Veo Render", type: "main", index: 0 }]] },
    "Start Veo Render": { main: [[{ node: "Wait 30s", type: "main", index: 0 }]] },
    "Wait 30s": { main: [[{ node: "Poll Veo", type: "main", index: 0 }]] },
    "Poll Veo": { main: [[{ node: "Render done?", type: "main", index: 0 }]] },
    "Render done?": {
      main: [
        [{ node: "Download MP4", type: "main", index: 0 }],
        [{ node: "Wait 30s", type: "main", index: 0 }],
      ],
    },
    "Download MP4": { main: [[{ node: "Upload to Drive", type: "main", index: 0 }]] },
    "Upload to Drive": { main: [[{ node: "Make Public", type: "main", index: 0 }]] },
    "Make Public": { main: [[{ node: "Schedule via Metricool MCP", type: "main", index: 0 }]] },
    "Gemini Chat Model": { ai_languageModel: [[{ node: "Schedule via Metricool MCP", type: "ai_languageModel", index: 0 }]] },
    "Metricool MCP": { ai_tool: [[{ node: "Schedule via Metricool MCP", type: "ai_tool", index: 0 }]] },
  },
  settings: { executionOrder: "v1" },
  pinData: {},
};

const out = path.join(repoRoot, "automations", "n8n", "torah-curated-pipeline.json");
fs.writeFileSync(out, JSON.stringify(workflow, null, 2) + "\n");
console.log(`Wrote ${out} (${bank.length} scripts embedded, ${fs.statSync(out).size} bytes)`);
