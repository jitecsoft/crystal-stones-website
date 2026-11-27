import { discoveryHeaders, mcpServerCard } from "@/lib/agent/mcp";

export const dynamic = "force-dynamic";

export function GET() {
  return Response.json(mcpServerCard(), { headers: discoveryHeaders });
}

export function OPTIONS() {
  return new Response(null, {
    status: 204,
    headers: {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    },
  });
}
