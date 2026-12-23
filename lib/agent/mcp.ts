import { agentTools } from "@/lib/agent/tools";
import { siteUrl } from "@/lib/site";

export const MCP_PROTOCOL_VERSION = "2025-06-18";

export function mcpServerCard() {
  const base = siteUrl.replace(/\/$/, "");
  return {
    $schema: "https://static.modelcontextprotocol.io/schemas/mcp-server-card/v1.json",
    version: "1.0",
    protocolVersion: MCP_PROTOCOL_VERSION,
    serverInfo: {
      name: "crystal-stones-agent-tools",
      title: "Crystal Stones Agent Tools",
      version: "1.0.0",
      description: "Read-only tools for exploring Crystal Stones material families and opening a pre-filled project requirement. No quoting or ordering is performed by this server.",
      homepage: base,
    },
    transport: {
      type: "streamable-http",
      endpoint: `${base}/api/mcp/`,
    },
    capabilities: {
      tools: { listChanged: false },
      resources: { listChanged: false },
    },
    authentication: { required: false, schemes: [] },
    instructions: "Call tools/list for the available read-only navigation tools, or open /llms.txt for a plain-language site summary.",
    tools: agentTools,
    resources: "dynamic",
  };
}

export const discoveryHeaders = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "public, max-age=3600",
  "Access-Control-Allow-Origin": "*",
  "X-Content-Type-Options": "nosniff",
};
