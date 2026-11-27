"use client";

import { useEffect, useRef } from "react";
import { agentTools, materialHref, requirementHref } from "@/lib/agent/tools";

type ModelContext = {
  registerTool: (tool: {
    name: string;
    description: string;
    inputSchema: Record<string, unknown>;
    execute: (input: Record<string, string | undefined>) => Promise<string>;
  }) => void;
};

/** Registers read-only navigation tools for in-browser agents on page load. */
export function AgentTools() {
  const registered = useRef(false);
  useEffect(() => {
    if (registered.current) return;
    const context = (navigator as Navigator & { modelContext?: ModelContext }).modelContext;
    if (!context) return;
    registered.current = true;
    try {
      context.registerTool({
        ...agentTools[0],
        inputSchema: agentTools[0].inputSchema as Record<string, unknown>,
        execute: async (input) => {
          const href = materialHref(input.family, input.origin);
          window.location.assign(href);
          return `Opening Crystal Stones material page: ${href}`;
        },
      });
      context.registerTool({
        ...agentTools[1],
        inputSchema: agentTools[1].inputSchema as Record<string, unknown>,
        execute: async (input) => {
          const href = requirementHref(input);
          window.location.assign(href);
          return `Opening the requirement builder: ${href}`;
        },
      });
    } catch {
      // Older browsers without WebMCP simply keep the normal site experience.
    }
  }, []);
  return null;
}
