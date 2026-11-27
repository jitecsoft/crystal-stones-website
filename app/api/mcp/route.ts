import { NextResponse, type NextRequest } from "next/server";
import { agentTools } from "@/lib/agent/tools";
import { MCP_PROTOCOL_VERSION, discoveryHeaders, mcpServerCard } from "@/lib/agent/mcp";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function ok(id: unknown, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result }, { headers: discoveryHeaders });
}

function error(id: unknown, code: number, message: string) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, error: { code, message } }, { headers: discoveryHeaders });
}

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => ({})) as { jsonrpc?: string; id?: unknown; method?: string };
  if (body.jsonrpc !== "2.0" || !body.method) return error(body.id, -32600, "Invalid JSON-RPC request.");
  switch (body.method) {
    case "initialize":
      return ok(body.id, {
        protocolVersion: MCP_PROTOCOL_VERSION,
        serverInfo: mcpServerCard().serverInfo,
        capabilities: { tools: { listChanged: false }, resources: { listChanged: false } },
      });
    case "tools/list":
      return ok(body.id, { tools: agentTools });
    case "resources/list":
      return ok(body.id, { resources: [
        { uri: "llms.txt", name: "Plain-language site summary", mimeType: "text/plain" },
        { uri: "index.md", name: "Homepage in Markdown", mimeType: "text/markdown" },
      ] });
    case "ping":
      return ok(body.id, {});
    default:
      return error(body.id, -32601, `Unknown method: ${body.method}`);
  }
}

export async function GET() {
  return NextResponse.json({
    name: "crystal-stones-agent-tools",
    status: "ok",
    note: "This is a read-only MCP endpoint. Send JSON-RPC POST requests (initialize, tools/list, resources/list, ping).",
    card: "/.well-known/mcp/server-card.json",
  }, { headers: discoveryHeaders });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type, Mcp-Session-Id",
    },
  });
}
