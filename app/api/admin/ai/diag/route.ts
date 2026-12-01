import { NextResponse } from "next/server";
import dns from "node:dns/promises";
import net from "node:net";
import { getMediaMember } from "@/lib/media/auth";
import { canReviewMedia } from "@/lib/media/domain";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Team-only network check for "Fill with AI".
 *
 * When the assistant says it cannot reach its provider, the cause is almost
 * always the hosting server's outbound network, not the key. This reports, for
 * a handful of hosts, what DNS returns, whether a TCP connection to port 443
 * works over IPv4 and IPv6, and whether an HTTPS request completes. It never
 * sends the API key and returns no configuration values.
 */
const HOSTS = [
  { host: "generativelanguage.googleapis.com", path: "/v1beta/openai/models" },
  { host: "www.google.com", path: "/" },
  { host: "api.openai.com", path: "/v1/models" },
  { host: "supabase.co", path: "/" }
];

function connectTest(host: string, family: 4 | 6) {
  return new Promise<string>((resolve) => {
    const started = Date.now();
    const socket = net.connect({ host, port: 443, family });
    const finish = (value: string) => {
      socket.removeAllListeners();
      socket.destroy();
      resolve(value);
    };
    socket.setTimeout(4000, () => finish("no answer within 4s"));
    socket.once("connect", () => finish(`${Date.now() - started}ms`));
    socket.once("error", (error: NodeJS.ErrnoException) => finish(error.code || error.message));
  });
}

async function check(host: string, path: string) {
  const entry: Record<string, unknown> = { host };
  try {
    const addresses = await dns.lookup(host, { all: true });
    entry.resolved = addresses.slice(0, 4).map((item) => `${item.address} (IPv${item.family})`);
  } catch (cause) {
    entry.resolved = cause instanceof Error ? cause.message : "lookup failed";
  }
  const [tcp4, tcp6] = await Promise.all([connectTest(host, 4), connectTest(host, 6)]);
  entry.tcp4 = tcp4;
  entry.tcp6 = tcp6;
  const started = Date.now();
  try {
    const response = await fetch(`https://${host}${path}`, { signal: AbortSignal.timeout(7000) });
    entry.https = `${response.status} in ${Date.now() - started}ms`;
  } catch (cause) {
    entry.https = `${cause instanceof Error ? cause.message : "failed"} after ${Date.now() - started}ms`;
  }
  return entry;
}

export async function GET() {
  const member = await getMediaMember();
  if (!member) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
  if (!canReviewMedia(member.role)) return NextResponse.json({ error: "Only editors and administrators can run this check." }, { status: 403 });

  const results = await Promise.all(HOSTS.map((item) => check(item.host, item.path)));
  return NextResponse.json({ node: process.version, checkedAt: new Date().toISOString(), results });
}
