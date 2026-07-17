#!/usr/bin/env node
// Builds automations/n8n/chaski-generate-ads-pipeline.json — renders Chaski ad
// videos with Veo from the veo_prompts in content/chaski-ads/ad-scripts.json,
// rotating through the 5 ads. Run from repo root:
//   node automations/scripts/gen-chaski-generate-workflow.mjs
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const repoRoot = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "..");
const ads = JSON.parse(fs.readFileSync(path.join(repoRoot, "content", "chaski-ads", "ad-scripts.json"), "utf8"));

const bank = ads.map(a => ({
  id: a.id,
  veo_prompt: a.veo_prompt,
  caption: a.caption,
  hashtags: a.hashtags,
  title: a.title,
  platforms: a.target_platforms,
}));

const selectorCode = `// Chaski ad rotation — renders a fresh Veo video for the next ad, never repeats until all used.
const BANK = ${JSON.stringify(bank)};

const staticData = $getWorkflowStaticData('global');
if (!Array.isArray(staticData.used)) staticData.used = [];
if (staticData.used.length >= BANK.length) staticData.used = [];

const next = BANK.find(a => !staticData.used.includes(a.id));
staticData.used.push(next.id);
staticData.lastPostedId = next.id;
staticData.lastPostedAt = new Date().toISOString();

const cfg = $('Brand Config').item.json;

return [{
  json: {
    ...next,
    hashtagsText: Array.isArray(next.hashtags) ? next.hashtags.join(' ') : '',
    platformsText: Array.isArray(next.platforms) ? next.platforms.join(', ') : '',
    brandName: cfg.brandName,
    aspectRatio: cfg.aspectRatio,
    remainingInCycle: BANK.length - staticData.used.length,
  }
}];`;

const workflow = {
  name: "Chaski Ads — Generate & Post (Veo + Metricool MCP)",
  meta: {
    description:
      "Renders a Chaski WhatsApp Transcription ad with Veo from the curated veo_prompts (rotating through all 5, never repeating until the set is exhausted), hosts on Drive, and schedules via the Metricool MCP to the Chaski brand. Use this instead of chaski-post-ads-pipeline when you want freshly-rendered ads rather than the pre-made Google Flow MP4s.",
  },
  nodes: [
    {
      parameters: { rule: { interval: [{ field: "cronExpression", expression: "0 11 * * 1-5" }] } },
      id: "node-schedule",
      name: "Daily 11:00 Mon-Fri",
      type: "n8n-nodes-base.scheduleTrigger",
      typeVersion: 1.2,
      position: [-820, 300],
    },
    {
      parameters: {
        assignments: {
          assignments: [
            { id: "a3", name: "brandName", value: "REPLACE_WITH_YOUR_CHASKI_BRAND_NAME", type: "string" },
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
      name: "Pick Next Ad",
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
      webhookId: "veo-poll-wait-chaski",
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
        name: "={{ $('Pick Next Ad').item.json.id }}.mp4",
        driveId: { mode: "list", value: "My Drive" },
        folderId: { mode: "list", value: "REPLACE_WITH_CHASKI_ADS_FOLDER_ID" },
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
        text: "=Schedule this video as a post for the Metricool brand named '{{ $('Pick Next Ad').item.json.brandName }}' on these platforms: {{ $('Pick Next Ad').item.json.platformsText }}.\n\nMedia URL (public): https://drive.google.com/uc?export=download&id={{ $('Upload to Drive').item.json.id }}\nCaption: {{ $('Pick Next Ad').item.json.caption }}\nHashtags: {{ $('Pick Next Ad').item.json.hashtagsText }}\n\nSchedule it for the next best posting time today. Use the Metricool tools to find the brand id and create the scheduled post. Confirm what you scheduled.",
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
    "Daily 11:00 Mon-Fri": { main: [[{ node: "Brand Config", type: "main", index: 0 }]] },
    "Brand Config": { main: [[{ node: "Pick Next Ad", type: "main", index: 0 }]] },
    "Pick Next Ad": { main: [[{ node: "Start Veo Render", type: "main", index: 0 }]] },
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

const out = path.join(repoRoot, "automations", "n8n", "chaski-generate-ads-pipeline.json");
fs.writeFileSync(out, JSON.stringify(workflow, null, 2) + "\n");
console.log(`Wrote ${out} (${bank.length} ads embedded, ${fs.statSync(out).size} bytes)`);
