import { categorySubfamilies, productCategories } from "../products/categories";
import dns from "node:dns";

/**
 * Catalogue assistant for the admin team.
 *
 * It looks at an uploaded image, optionally checks public reference material
 * for the stone name, and returns the fields the media library and product
 * form need. The provider is any OpenAI-compatible chat API, configured with
 * AI_API_KEY, AI_BASE_URL and AI_MODEL.
 *
 * The copy rules are deliberately conservative: the assistant never invents
 * certifications, prices, quarry names or availability — unknown facts are
 * left empty and confirmed on enquiry.
 */

// Some hosting containers advertise IPv6 but have no working route for it.
// Google's API then hangs on connect until the request is aborted. Preferring
// IPv4 first avoids that without affecting hosts where IPv6 works.
try {
  dns.setDefaultResultOrder("ipv4first");
} catch {
  // Older Node versions ignore this; the request timeouts still apply.
}

export type AiFields = {
  title?: string;
  alt_text?: string;
  caption?: string;
  description?: string;
  summary?: string;
  seo_title?: string;
  seo_description?: string;
  tags?: string[];
  category?: string;
  subfamily?: string;
  colours?: string[];
  patterns?: string[];
  finishes?: string[];
  applications?: string[];
  origin_country?: string;
  origin_region?: string;
  care_notes?: string;
};

export type AiFillResult = { fields: AiFields; sources: string[]; note: string };

export function aiConfigured() {
  return Boolean(process.env.AI_API_KEY);
}

export function aiBaseUrl() {
  return (process.env.AI_BASE_URL || "https://api.openai.com/v1").replace(/\/+$/, "");
}

export function aiModel() {
  return process.env.AI_MODEL || "gpt-4o-mini";
}

/**
 * Models to try when the primary one is busy (Gemini returns 503/429 during
 * demand spikes). Override with AI_MODEL_FALLBACKS (comma separated).
 */
function aiModelCandidates() {
  const primary = aiModel();
  const configured = (process.env.AI_MODEL_FALLBACKS || "")
    .split(",")
    .map((value) => value.trim())
    .filter(Boolean);
  // The full "flash" models frequently return 503 during demand spikes while
  // the lite variants keep answering, so try the lite models first. They still
  // accept images and return strict JSON.
  const defaults = primary.startsWith("gemini")
    ? ["gemini-3.5-flash-lite", "gemini-flash-lite-latest", "gemini-3.1-flash-lite", "gemini-3.6-flash", "gemini-flash-latest"]
    : [];
  return [primary, ...configured, ...defaults.filter((model) => model !== primary)].filter((model, index, list) => list.indexOf(model) === index);
}

export type AiProbe = { ok: boolean; model?: string; error?: string };

/**
 * Team-only diagnostic: ask the configured provider for a one-word reply so
 * the admin screen can distinguish "no key", "key rejected" and "model busy"
 * without exposing the key. Uses the same model order as the real request.
 */
export async function probeAi(): Promise<AiProbe> {
  if (!aiConfigured()) return { ok: false, error: "AI_API_KEY is not set on the server." };
  let lastError = "";
  for (const model of aiModelCandidates().slice(0, 2)) {
    try {
      const response = await fetch(`${aiBaseUrl()}/chat/completions`, {
        method: "POST",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
        body: JSON.stringify({
          model,
          messages: [{ role: "user", content: "Reply with the single word OK." }],
          temperature: 0,
          max_tokens: 5
        }),
        signal: AbortSignal.timeout(5000)
      });
      if (response.ok) return { ok: true, model };
      lastError = `${model}: HTTP ${response.status} ${(await response.text()).slice(0, 160)}`;
      if (response.status === 401 || response.status === 403) break;
    } catch (cause) {
      lastError = `${model}: ${cause instanceof Error ? cause.message : "network error"}`;
    }
  }
  return { ok: false, error: lastError || "No model answered." };
}

const USER_AGENT = "CrystalStonesCatalogue/1.0 (admin catalogue assistant)";

/** Words that appear in nearly every stone query and cannot identify a reference. */
const GENERIC_WORDS = new Set([
  "marble", "stone", "stones", "slab", "slabs", "surface", "surfaces", "porcelain", "granite",
  "onyx", "sintered", "countertop", "countertops", "limestone", "travertine", "sandstone", "quartzite",
  "quartz", "collection", "catalogue", "catalog", "series", "design", "range", "product", "colour",
  "color", "tile", "tiles", "kitchen", "bathroom", "wall", "floor", "flooring", "cladding"
]);

/** Tokens that must appear in a reference title for it to be about this material. */
function identifyingTokens(query: string) {
  return query
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((token) => token.length >= 4 && !GENERIC_WORDS.has(token));
}

async function fetchWikipedia(query: string): Promise<{ text: string; sources: string[] }> {
  try {
    const searchUrl = `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(query)}&srlimit=5&format=json&origin=*`;
    const response = await fetch(searchUrl, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(3500) });
    if (!response.ok) return { text: "", sources: [] };
    const data = await response.json();
    const tokens = identifyingTokens(query);
    const hits = (data?.query?.search ?? []).filter((hit: { title?: string }) => {
      if (!tokens.length) return true;
      const title = (hit.title ?? "").toLowerCase();
      return tokens.some((token) => title.includes(token));
    }).slice(0, 2);
    if (!hits.length) return { text: "", sources: [] };
    const snippets = hits.map((hit: { snippet?: string }) => (hit.snippet ?? "").replace(/<[^>]+>/g, "")).join(" ");
    let extract = "";
    try {
      const titles = hits.map((hit: { title: string }) => hit.title).join("|");
      const extractUrl = `https://en.wikipedia.org/w/api.php?action=query&prop=extracts&exintro=1&explaintext=1&format=json&origin=*&titles=${encodeURIComponent(titles)}`;
      const extractResponse = await fetch(extractUrl, { headers: { "User-Agent": USER_AGENT }, signal: AbortSignal.timeout(3500) });
      if (extractResponse.ok) {
        const pages = (await extractResponse.json())?.query?.pages ?? {};
        extract = Object.values(pages as Record<string, { extract?: string }>)
          .map((page) => page.extract ?? "")
          .join("\n")
          .slice(0, 2500);
      }
    } catch {
      extract = "";
    }
    return { text: [snippets, extract].filter(Boolean).join("\n").slice(0, 2200), sources: hits.map((hit: { title: string }) => `Wikipedia · ${hit.title}`) };
  } catch {
    return { text: "", sources: [] };
  }
}

async function fetchWebResults(query: string): Promise<{ text: string; sources: string[] }> {
  try {
    const response = await fetch("https://lite.duckduckgo.com/lite/", {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded", "User-Agent": USER_AGENT },
      body: new URLSearchParams({ q: query }).toString(),
      signal: AbortSignal.timeout(3500)
    });
    if (!response.ok) return { text: "", sources: [] };
    const html = await response.text();
    const links = [...html.matchAll(/href="(https?:\/\/[^"]+)"/g)]
      .map((match) => match[1])
      .filter((url) => !url.includes("duckduckgo.com"))
      .slice(0, 6);
    const tokens = identifyingTokens(query);
    const relevantLinks = links.filter((url) => {
      if (!tokens.length) return true;
      const lowered = url.toLowerCase();
      return tokens.some((token) => lowered.includes(token));
    });
    const text = html
      .replace(/<script[\s\S]*?<\/script>/gi, " ")
      .replace(/<style[\s\S]*?<\/style>/gi, " ")
      .replace(/<[^>]+>/g, " ")
      .replace(/&nbsp;/g, " ")
      .replace(/&amp;/g, "&")
      .replace(/\s+/g, " ")
      .trim()
      .slice(0, 2200);
    const sources = (relevantLinks.length ? relevantLinks : links).slice(0, 4).map((url) => url.replace(/^https?:\/\//, "").split("/")[0]);
    return { text, sources };
  } catch {
    return { text: "", sources: [] };
  }
}

/** Best-effort public reference material for the stone name. */
export async function gatherWebContext(query: string) {
  if (!query) return { text: "", sources: [] };
  const [wiki, web] = await Promise.all([fetchWikipedia(query), fetchWebResults(query)]);
  return { text: [wiki.text, web.text].filter(Boolean).join("\n\n").slice(0, 3500), sources: [...wiki.sources, ...web.sources] };
}

function categoryList() {
  return productCategories.map((category) => category.slug).join(", ");
}

function subfamilyList() {
  return Object.entries(categorySubfamilies)
    .map(([category, subs]) => `${category}: ${subs.map((sub) => sub.slug).join(", ")}`)
    .join("\n");
}

function systemPrompt(mode: "media" | "product") {
  return [
    "You are the catalogue editor for Crystal Stones, an Indian supplier of natural stone and architectural surfaces (sintered stone, porcelain slabs, marble, granite, onyx, sandstone, travertine).",
    "You write for B2B architects, designers and contractors reading on a website.",
    mode === "media"
      ? "You are captioning one catalogue photograph."
      : "You are completing one product record in the catalogue.",
    "Rules:",
    "1. Describe only what you can actually see in the image and what the provided reference text states. Never invent certifications, prices, quarry names, thicknesses, formats, availability or awards.",
    "2. If a fact is unknown, leave the field empty rather than guessing.",
    "3. Write in plain, confident, trade-aware English. No hype, no emoji.",
    "4. Use the British spelling style already used on the site (colour, finish, surface).",
    "5. Alt text must describe the actual image for accessibility, under 240 characters.",
    `6. "category" must be one of: ${categoryList()}.`,
    `7. "subfamily" must be empty or one of the colour families listed for the chosen category:\n${subfamilyList()}`,
    '8. Any natural marble quarried in India (for example Makrana, Fantasy Brown, Banswara, Rainforest) must use category "indian-marble", never "marble". Marble from Italy, Turkey, Spain, Greece, Portugal or any other country uses "marble".',
    "9. SEO title under 60 characters, SEO description under 155 characters, tags between 3 and 6 short lowercase entries.",
    "Return only a JSON object with these keys and no commentary:",
    '{"title":"","alt_text":"","caption":"","description":"","summary":"","seo_title":"","seo_description":"","tags":[],"category":"","subfamily":"","colours":[],"patterns":[],"finishes":[],"applications":[],"origin_country":"","origin_region":"","care_notes":""}'
  ].join("\n");
}

function userPrompt(input: { name?: string; description?: string; hint?: string; contextText: string; hasImage: boolean; mode: "media" | "product" }) {
  const parts: string[] = [];
  parts.push(input.hasImage
    ? "A catalogue photograph is attached. Base the visual description on what the image shows."
    : "No photograph is attached, so describe the material from the name and description only, and leave visual claims out.");
  if (input.name) parts.push(`Name given by the team: ${input.name}`);
  if (input.description) parts.push(`Team description: ${input.description}`);
  if (input.hint) parts.push(`Extra note from the team: ${input.hint}`);
  if (input.contextText) parts.push(`Public reference material found online (may be unreliable — use only what clearly matches this material):\n${input.contextText}`);
  else parts.push("No public reference material was found. Work from the image and the team notes only, and leave unknown facts empty.");
  parts.push(input.mode === "media"
    ? "Return the caption fields for this photograph."
    : "Return the product fields, including a short summary for listing cards and care notes that stay general.");
  return parts.join("\n\n");
}

async function callModel(imageDataUrl: string | null, prompt: string, mode: "media" | "product"): Promise<string> {
  const content: (Record<string, unknown> | { type: string; text: string })[] = [{ type: "text", text: prompt }];
  if (imageDataUrl) content.push({ type: "image_url", image_url: { url: imageDataUrl } });
  const base = {
    messages: [
      { role: "system", content: systemPrompt(mode) },
      { role: "user", content: content as unknown as string }
    ],
    temperature: 0.35
  };
  const send = (payload: Record<string, unknown>) => fetch(`${aiBaseUrl()}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify(payload),
    signal: AbortSignal.timeout(8000)
  });

  // Ask for strict JSON first, then fall back for providers that do not
  // support JSON mode, then for providers that reject image payloads.
  const attempts: Record<string, unknown>[] = [
    { ...base, response_format: { type: "json_object" } },
    { ...base },
    { ...base, response_format: { type: "json_object" }, messages: [{ role: "system", content: systemPrompt(mode) }, { role: "user", content: prompt }] },
    { ...base, messages: [{ role: "system", content: systemPrompt(mode) }, { role: "user", content: prompt }] }
  ];

  let lastStatus = 0;
  let lastDetail = "";
  let sawNetworkError = false;
  // Bound the whole attempt so a struggling provider or a hosting network that
  // cannot reach it fails quickly instead of leaving the admin button spinning.
  const deadline = Date.now() + 12_000;
  for (const model of aiModelCandidates().slice(0, 3)) {
    for (const attempt of attempts) {
      if (Date.now() > deadline) break;
      let response: Response;
      try {
        response = await send({ ...attempt, model });
      } catch (cause) {
        // Timeout or network failure: another payload variant will not help,
        // so move straight to the next model.
        sawNetworkError = true;
        lastDetail = cause instanceof Error ? cause.message : "network error";
        break;
      }
      if (response.ok) {
        const data = await response.json();
        const raw = data?.choices?.[0]?.message?.content;
        const text = Array.isArray(raw)
          ? raw.map((part: { text?: string }) => part?.text ?? "").join("")
          : typeof raw === "string" ? raw : "";
        if (text.trim()) return text;
        throw new Error("The AI provider returned an empty response.");
      }
      lastStatus = response.status;
      lastDetail = await response.text().catch(() => "");
      // Busy or overloaded: try the next model rather than failing the request.
      if (response.status === 503 || response.status === 429 || response.status === 529) break;
      if (response.status !== 400 && response.status !== 404 && response.status !== 415) {
        throw new Error(`The AI provider returned an error (${lastStatus}). ${lastDetail.slice(0, 200)}`);
      }
    }
    if (Date.now() > deadline) break;
  }
  const detail = lastDetail.slice(0, 160);
  if (sawNetworkError && !lastStatus) {
    throw new Error(`The assistant could not reach its provider from the server. ${detail || "No response was returned."}`);
  }
  throw new Error(`The AI provider is busy or the model is unavailable (${lastStatus}). ${detail}`);
}

function extractJson(text: string): Record<string, unknown> {
  const fenced = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  const candidate = fenced ? fenced[1] : text;
  const start = candidate.indexOf("{");
  const end = candidate.lastIndexOf("}");
  if (start === -1 || end === -1 || end <= start) throw new Error("The AI response could not be read as JSON.");
  return JSON.parse(candidate.slice(start, end + 1)) as Record<string, unknown>;
}

function cleanText(value: unknown, max: number) {
  if (typeof value !== "string") return undefined;
  const trimmed = value.replace(/\s+/g, " ").trim();
  return trimmed ? trimmed.slice(0, max) : undefined;
}

function cleanList(value: unknown, max = 24): string[] | undefined {
  if (!Array.isArray(value)) return undefined;
  const items = value
    .map((item) => (typeof item === "string" ? item.trim() : ""))
    .filter(Boolean)
    .slice(0, max);
  return items.length ? items : undefined;
}

export function sanitizeFields(raw: Record<string, unknown>): AiFields {
  const fields: AiFields = {};
  const title = cleanText(raw.title, 180);
  if (title) fields.title = title;
  const alt = cleanText(raw.alt_text, 240);
  if (alt) fields.alt_text = alt;
  const caption = cleanText(raw.caption, 500);
  if (caption) fields.caption = caption;
  const description = cleanText(raw.description, 2000);
  if (description) fields.description = description;
  const summary = cleanText(raw.summary, 500);
  if (summary) fields.summary = summary;
  const seoTitle = cleanText(raw.seo_title, 60);
  if (seoTitle) fields.seo_title = seoTitle;
  const seoDescription = cleanText(raw.seo_description, 155);
  if (seoDescription) fields.seo_description = seoDescription;
  const careNotes = cleanText(raw.care_notes, 1000);
  if (careNotes) fields.care_notes = careNotes;
  const originCountry = cleanText(raw.origin_country, 120);
  if (originCountry) fields.origin_country = originCountry;
  const originRegion = cleanText(raw.origin_region, 120);
  if (originRegion) fields.origin_region = originRegion;
  const tags = cleanList(raw.tags, 12);
  if (tags) fields.tags = tags.map((tag) => tag.toLowerCase()).slice(0, 12);
  const colours = cleanList(raw.colours);
  if (colours) fields.colours = colours;
  const patterns = cleanList(raw.patterns);
  if (patterns) fields.patterns = patterns;
  const finishes = cleanList(raw.finishes);
  if (finishes) fields.finishes = finishes;
  const applications = cleanList(raw.applications);
  if (applications) fields.applications = applications;
  const category = typeof raw.category === "string" ? raw.category.trim() : "";
  if (productCategories.some((item) => item.slug === category)) fields.category = category;
  // Keep Indian-origin marble in the Indian marble section even when the model
  // (or a quick manual entry) leaves the default "marble" category.
  if (fields.category === "marble" && /india/i.test(fields.origin_country ?? "")) {
    fields.category = "indian-marble";
  }
  const targetCategory = fields.category ?? category;
  const subfamily = typeof raw.subfamily === "string" ? raw.subfamily.trim() : "";
  const remappedSubfamily = targetCategory === "indian-marble" ? subfamily.replace(/^marble-/, "indian-marble-") : subfamily;
  if (remappedSubfamily && (categorySubfamilies as Record<string, { slug: string }[]>)[targetCategory]?.some((item) => item.slug === remappedSubfamily)) {
    fields.subfamily = remappedSubfamily;
  }
  return fields;
}

export type StoneRegion = { box: [number, number, number, number] } | { found: false };

/**
 * Vision helper: locate the main stone slab in a photograph and return its
 * bounding box (normalised 0-1000, y-first) so the upload pipeline can crop
 * stands, clamps and background out of product photos. Returns null when the
 * assistant is not configured or cannot answer; the caller then falls back
 * to local heuristics.
 */
export async function detectStoneRegion(imageDataUrl: string): Promise<StoneRegion | null> {
  if (!aiConfigured()) return null;
  const system = "You are a photo editor for a natural-stone catalogue. You reply with strict JSON only — no commentary.";
  const user = [
    "Locate the main stone slab or stone surface in this photograph (natural stone slab, tile sample or sintered-stone surface).",
    'Return JSON: {"found":true,"box_2d":[ymin,xmin,ymax,xmax]} using coordinates normalised to 0-1000, y before x.',
    "The box must tightly frame the stone and exclude stands, clamps, hands, tables, walls, floors and other props.",
    "If several pieces are visible, box the single most prominent one.",
    'If there is no clearly visible stone slab, or it covers under roughly 15% of the photo, return {"found":false,"box_2d":null}.'
  ].join(" ");
  const content = [
    { type: "text", text: user },
    { type: "image_url", image_url: { url: imageDataUrl } }
  ];
  const send = (payload: Record<string, unknown>) => fetch(`${aiBaseUrl()}/chat/completions`, {
    method: "POST",
    headers: { "Content-Type": "application/json", Authorization: `Bearer ${process.env.AI_API_KEY}` },
    body: JSON.stringify(payload),
    // Uploads call this on the request path. A slow or busy provider must not
    // hold the upload open, so keep each probe short and try only two models.
    signal: AbortSignal.timeout(5000)
  });
  const attempts: Record<string, unknown>[] = [
    { response_format: { type: "json_object" } },
    {}
  ];
  for (const model of aiModelCandidates().slice(0, 2)) {
    for (const attempt of attempts) {
      try {
        const response = await send({
          model,
          temperature: 0.1,
          messages: [
            { role: "system", content: system },
            { role: "user", content: content as unknown as string }
          ],
          ...attempt
        });
        if (!response.ok) break; // next candidate model
        const data = await response.json();
        const raw = data?.choices?.[0]?.message?.content;
        const text = Array.isArray(raw)
          ? raw.map((part: { text?: string }) => part?.text ?? "").join("")
          : typeof raw === "string" ? raw : "";
        if (!text.trim()) continue;
        const parsed = extractJson(text);
        if (parsed.found === false) return { found: false };
        const box = parsed.box_2d;
        if (Array.isArray(box) && box.length === 4 && box.every((value) => typeof value === "number" && value >= -5 && value <= 1005)) {
          const [ymin, xmin, ymax, xmax] = box as number[];
          if (ymax > ymin + 20 && xmax > xmin + 20) return { box: [ymin, xmin, ymax, xmax] };
        }
        return null;
      } catch {
        continue;
      }
    }
  }
  return null;
}

export async function aiFill(input: {
  imageDataUrl?: string | null;
  name?: string;
  description?: string;
  hint?: string;
  contextText?: string;
  sources?: string[];
  mode: "media" | "product";
}): Promise<AiFillResult> {
  const prompt = userPrompt({
    name: input.name,
    description: input.description,
    hint: input.hint,
    contextText: input.contextText ?? "",
    hasImage: Boolean(input.imageDataUrl),
    mode: input.mode
  });
  const raw = extractJson(await callModel(input.imageDataUrl ?? null, prompt, input.mode));
  const fields = sanitizeFields(raw);
  const filled = Object.keys(fields).length;
  return {
    fields,
    sources: input.sources ?? [],
    note: filled
      ? "Fields filled in. Review the wording, then save — the team stays responsible for what is published."
      : "The AI did not return usable details. Add the name or a one-line description and try again."
  };
}
