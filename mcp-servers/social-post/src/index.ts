#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { z } from "zod";

const METRICOOL_BASE = "https://app.metricool.com/api/v2";
const API_TOKEN = process.env.METRICOOL_API_TOKEN ?? "";
const USER_TOKEN = process.env.METRICOOL_USER_TOKEN ?? "";

const headers = () => ({
  "Content-Type": "application/json",
  "X-API-Key": API_TOKEN,
  "X-User-Token": USER_TOKEN,
});

async function metricoolFetch(path: string, options: RequestInit = {}) {
  const url = `${METRICOOL_BASE}${path}`;
  const res = await fetch(url, { ...options, headers: { ...headers(), ...((options.headers as Record<string, string>) ?? {}) } });
  if (!res.ok) {
    const body = await res.text();
    throw new Error(`Metricool ${options.method ?? "GET"} ${path} → ${res.status}: ${body}`);
  }
  return res.json();
}

const server = new McpServer({
  name: "social-post-mcp",
  version: "1.0.0",
});

// ── List brands ────────────────────────────────────────────────────────────────
server.tool(
  "list_brands",
  "List all brand accounts connected to this Metricool workspace",
  {},
  async () => {
    const data = await metricoolFetch("/brands");
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Schedule a post ────────────────────────────────────────────────────────────
server.tool(
  "schedule_post",
  "Schedule a social media post via Metricool REST API",
  {
    brand_id: z.string().describe("Metricool brand ID (from list_brands)"),
    platforms: z
      .array(z.enum(["tiktok", "instagram", "youtube", "linkedin", "facebook", "twitter", "threads", "pinterest", "bluesky"]))
      .describe("Target platforms"),
    caption: z.string().describe("Post caption / text"),
    media_url: z.string().optional().describe("Public URL of video or image to attach"),
    scheduled_at: z
      .string()
      .optional()
      .describe("ISO 8601 datetime to schedule (omit for best-time auto-scheduling)"),
    hashtags: z.array(z.string()).optional().describe("Hashtags to append to caption"),
    title: z.string().optional().describe("Title (used for YouTube / LinkedIn)"),
    first_comment: z.string().optional().describe("First comment text (Instagram, TikTok)"),
  },
  async ({ brand_id, platforms, caption, media_url, scheduled_at, hashtags, title, first_comment }) => {
    const fullCaption = hashtags?.length
      ? `${caption}\n\n${hashtags.join(" ")}`
      : caption;

    const body: Record<string, unknown> = {
      brandId: brand_id,
      networks: platforms,
      text: fullCaption,
    };

    if (media_url) body.mediaUrls = [media_url];
    if (scheduled_at) body.scheduledAt = scheduled_at;
    if (title) body.title = title;
    if (first_comment) body.firstComment = first_comment;

    const data = await metricoolFetch("/posts", {
      method: "POST",
      body: JSON.stringify(body),
    });

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Upload media (returns hosted URL) ─────────────────────────────────────────
server.tool(
  "upload_media_url",
  "Tell Metricool to ingest a media file from a public URL so it can be attached to posts",
  {
    brand_id: z.string().describe("Metricool brand ID"),
    url: z.string().describe("Publicly accessible video or image URL"),
    filename: z.string().optional().describe("Suggested filename including extension"),
  },
  async ({ brand_id, url, filename }) => {
    const body: Record<string, unknown> = { brandId: brand_id, url };
    if (filename) body.filename = filename;

    const data = await metricoolFetch("/media/upload-url", {
      method: "POST",
      body: JSON.stringify(body),
    });

    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Get scheduled posts ────────────────────────────────────────────────────────
server.tool(
  "list_scheduled_posts",
  "List upcoming scheduled posts for a brand",
  {
    brand_id: z.string().describe("Metricool brand ID"),
    limit: z.number().optional().default(20).describe("Max posts to return"),
  },
  async ({ brand_id, limit }) => {
    const data = await metricoolFetch(`/posts?brandId=${brand_id}&limit=${limit}&status=scheduled`);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Delete a scheduled post ────────────────────────────────────────────────────
server.tool(
  "delete_post",
  "Delete a scheduled post by its Metricool post ID",
  {
    post_id: z.string().describe("Metricool post ID to delete"),
  },
  async ({ post_id }) => {
    const data = await metricoolFetch(`/posts/${post_id}`, { method: "DELETE" });
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Best time suggestions ──────────────────────────────────────────────────────
server.tool(
  "get_best_time",
  "Get Metricool's recommended best posting time for a brand and platform",
  {
    brand_id: z.string().describe("Metricool brand ID"),
    platform: z.string().describe("Platform slug e.g. instagram, tiktok"),
  },
  async ({ brand_id, platform }) => {
    const data = await metricoolFetch(`/brands/${brand_id}/best-time?network=${platform}`);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

// ── Analytics ─────────────────────────────────────────────────────────────────
server.tool(
  "get_analytics",
  "Fetch post performance analytics for a brand over a date range",
  {
    brand_id: z.string().describe("Metricool brand ID"),
    start_date: z.string().describe("Start date YYYY-MM-DD"),
    end_date: z.string().describe("End date YYYY-MM-DD"),
    platform: z.string().optional().describe("Filter by platform slug"),
  },
  async ({ brand_id, start_date, end_date, platform }) => {
    let path = `/analytics?brandId=${brand_id}&from=${start_date}&to=${end_date}`;
    if (platform) path += `&network=${platform}`;
    const data = await metricoolFetch(path);
    return {
      content: [{ type: "text", text: JSON.stringify(data, null, 2) }],
    };
  }
);

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main().catch(console.error);
