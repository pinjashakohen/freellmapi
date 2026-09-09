import { Server } from "@modelcontextprotocol/sdk/server/index.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";

const API_KEY = process.env.GEMINI_API_KEY || "";
const BASE_URL = "https://generativelanguage.googleapis.com/v1beta";

const server = new Server(
  { name: "google-veo-mcp", version: "1.0.0" },
  { capabilities: { tools: {} } }
);

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    {
      name: "generate_video",
      description:
        "Generate a 9:16 vertical video using Google Veo. Returns a job name to poll.",
      inputSchema: {
        type: "object",
        properties: {
          prompt: { type: "string", description: "Visual scene description (no spoken words)" },
          aspect_ratio: {
            type: "string",
            enum: ["9:16", "16:9"],
            default: "9:16",
            description: "Aspect ratio for the video",
          },
          duration_seconds: {
            type: "number",
            default: 8,
            description: "Video duration in seconds (5-8)",
          },
        },
        required: ["prompt"],
      },
    },
    {
      name: "poll_video_job",
      description: "Poll a Veo generation job until complete. Returns video URL when done.",
      inputSchema: {
        type: "object",
        properties: {
          job_name: {
            type: "string",
            description: "Job name returned by generate_video",
          },
        },
        required: ["job_name"],
      },
    },
    {
      name: "generate_script",
      description:
        "Generate a faceless short video script (hook + VO + veo_prompt + caption + hashtags) using Gemini Flash.",
      inputSchema: {
        type: "object",
        properties: {
          topic: { type: "string", description: "Torah/wisdom topic to script" },
          template: {
            type: "string",
            enum: [
              "wisdom_nugget",
              "story",
              "question_hook",
              "contrast",
              "list",
              "myth_buster",
            ],
            description: "Script template style",
          },
          niche: {
            type: "string",
            default: "Torah & Ancestral Wisdom",
            description: "Content niche for tone calibration",
          },
        },
        required: ["topic"],
      },
    },
    {
      name: "generate_audio_script",
      description: "Generate ElevenLabs-ready TTS text from a script (cleaned, no stage directions).",
      inputSchema: {
        type: "object",
        properties: {
          script: { type: "string", description: "The full VO script text" },
          pace: {
            type: "string",
            enum: ["slow", "medium", "fast"],
            default: "medium",
          },
        },
        required: ["script"],
      },
    },
  ],
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name, arguments: args } = request.params;

  if (name === "generate_video") {
    const { prompt, aspect_ratio = "9:16", duration_seconds = 8 } = args as {
      prompt: string;
      aspect_ratio?: string;
      duration_seconds?: number;
    };

    const res = await fetch(
      `${BASE_URL}/models/veo-3.0-generate-001:predictLongRunning?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: {
            aspectRatio: aspect_ratio,
            durationSeconds: duration_seconds,
          },
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Error: ${err}` }], isError: true };
    }

    const data = (await res.json()) as { name: string };
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ job_name: data.name, status: "pending", message: "Poll with poll_video_job every 15-30 seconds." }),
        },
      ],
    };
  }

  if (name === "poll_video_job") {
    const { job_name } = args as { job_name: string };

    const res = await fetch(
      `${BASE_URL}/${job_name}?key=${API_KEY}`
    );

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Poll error: ${err}` }], isError: true };
    }

    const data = (await res.json()) as {
      done?: boolean;
      response?: { generateVideoResponse?: { generatedSamples?: { video?: { uri?: string } }[] } };
      error?: { message: string };
    };

    if (data.error) {
      return { content: [{ type: "text", text: `Generation failed: ${data.error.message}` }], isError: true };
    }

    if (!data.done) {
      return { content: [{ type: "text", text: JSON.stringify({ status: "pending", job_name }) }] };
    }

    const uri = data.response?.generateVideoResponse?.generatedSamples?.[0]?.video?.uri;
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({ status: "complete", video_url: uri, job_name }),
        },
      ],
    };
  }

  if (name === "generate_script") {
    const { topic, template = "wisdom_nugget", niche = "Torah & Ancestral Wisdom" } =
      args as { topic: string; template?: string; niche?: string };

    const systemPrompt = `You are a faceless short-form scriptwriter for the niche: ${niche}.
Template: ${template}.
Produce ONE 30-45 second vertical short video script.
Return STRICT JSON with these keys:
- title: string (<=70 chars, hooky)
- hook: string (first 3 seconds, attention-grabbing)
- script: string (spoken VO — hook + teaching + modern application + CTA, ~80-100 words)
- veo_prompt: string (vivid 9:16 cinematic visual-only prompt, non-photorealistic/illustrated style, no on-screen text, no people closeups)
- caption: string (platform-ready, ends with a question)
- hashtags: array of 5 strings`;

    const res = await fetch(
      `${BASE_URL}/models/gemini-2.5-flash:generateContent?key=${API_KEY}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          contents: [{ parts: [{ text: `Topic: ${topic}` }] }],
          systemInstruction: { parts: [{ text: systemPrompt }] },
          generationConfig: { responseMimeType: "application/json" },
        }),
      }
    );

    if (!res.ok) {
      const err = await res.text();
      return { content: [{ type: "text", text: `Script error: ${err}` }], isError: true };
    }

    const data = (await res.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const raw = data.candidates?.[0]?.content?.parts?.[0]?.text ?? "{}";
    return { content: [{ type: "text", text: raw }] };
  }

  if (name === "generate_audio_script") {
    const { script, pace = "medium" } = args as { script: string; pace?: string };
    const paceNote =
      pace === "slow" ? " Speak slowly and with pauses." : pace === "fast" ? " Speak at a brisk energetic pace." : "";
    const cleaned = script
      .replace(/\[.*?\]/g, "")
      .replace(/\(.*?\)/g, "")
      .trim();
    return {
      content: [
        {
          type: "text",
          text: JSON.stringify({
            tts_text: cleaned + paceNote,
            char_count: cleaned.length,
            estimated_seconds: Math.round(cleaned.split(" ").length / (pace === "fast" ? 3.5 : pace === "slow" ? 2 : 2.7)),
          }),
        },
      ],
    };
  }

  return { content: [{ type: "text", text: `Unknown tool: ${name}` }], isError: true };
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Google Veo MCP server running on stdio");
}

main().catch(console.error);
