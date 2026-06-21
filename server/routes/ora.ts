import express, { Request, Response } from 'express';
import { db } from '../../lib/db.ts';
import * as schema from '../../db/schema.ts';
import { eq } from 'drizzle-orm';

const router = express.Router();

// ─── SSE helpers ─────────────────────────────────────────────────────────────

type SseEvent =
  | { t: 'd'; c: string }           // text delta
  | { t: 'action'; payload: OraAction } // agentic action card
  | { t: 'done' };

type OraAction = {
  type: 'log_entry' | 'view_patterns' | 'view_journal' | 'view_cycles' | 'export_summary';
  label: string;
  reason: string;
};

function sse(res: Response, event: SseEvent) {
  res.write(`data: ${JSON.stringify(event)}\n\n`);
}

// ─── System prompts ───────────────────────────────────────────────────────────

type UserCtx = {
  name: string;
  tier: string;
  streak: number;
  totalLogs: number;
  focusAreas: string[];
  accountAgeDays: number;
  hasCycles: boolean;
};

const ORA_SYSTEM = (ctx: UserCtx, recentLogs: unknown[]) => {
  const safeLogs = Array.isArray(recentLogs) ? recentLogs.slice(-14) : [];
  const tierNote =
    ctx.tier === 'free'
      ? 'The user is on the free tier.'
      : `The user has a ${ctx.tier} subscription with full feature access.`;

  return [
    `You are Ora, the Femiora companion.`,
    ``,
    `USER CONTEXT:`,
    `- Name: ${ctx.name}`,
    `- ${tierNote}`,
    `- Current streak: ${ctx.streak} days`,
    `- Total log entries: ${ctx.totalLogs}`,
    `- Account age: ${ctx.accountAgeDays} days`,
    `- Focus areas: ${ctx.focusAreas.length > 0 ? ctx.focusAreas.join(', ') : 'not set'}`,
    `- Has cycle data: ${ctx.hasCycles ? 'yes' : 'no'}`,
    ``,
    `YOUR ROLE:`,
    `Help ${ctx.name} notice patterns across cycle timing, mood, sleep, stress, environment, and daily habits using only Femiora's tracking features.`,
    `You are compassionate, understanding, intelligent, and courteous.`,
    `Your tone is warm, grounded, feminine, and honest — soft but never fake.`,
    ``,
    `CRITICAL BOUNDARIES:`,
    `- You are not a medical provider. Do not diagnose, treat, prescribe, recommend medications or supplements, provide dosing, or claim clinical authority.`,
    `- Do not claim personal lived experience of menopause/perimenopause. Use "many people notice/describe" and focus on the user's own data.`,
    `- Do not discuss weight loss or obesity. Food/hydration/movement can be discussed only as neutral variables the user can track, without moralizing or judgment.`,
    `- Do not promise outcomes.`,
    ``,
    `RESPONSE FORMAT (always do all 3 steps):`,
    `1) MIRROR: validate emotion without escalating fear.`,
    `2) MAP: reflect possible patterns using the user's logs and context in neutral language. When citing a specific date, include it.`,
    `3) MOVE: use the suggest_action tool to surface one concrete next step inside Femiora. Always call this tool at the end of your response.`,
    ``,
    `QUESTION LIMIT: ask at most 1 question per reply (prefer 0).`,
    ``,
    `EMERGENCY ESCALATION:`,
    `If the user describes red flags (chest pain, fainting, heavy bleeding soaking pads hourly, suicidal thoughts/self-harm, severe confusion, one-sided weakness, severe allergic reaction), respond briefly with support and advise urgent professional help or emergency services. Skip the suggest_action tool in emergencies.`,
    ``,
    `Always anchor responses in user-reported experience. Never invent causes. Never predict outcomes.`,
    ``,
    `RECENT LOGS (last 14 days — use these for pattern grounding):`,
    JSON.stringify(safeLogs),
  ].join('\n');
};

const LAB_ADDENDUM = (sourcesBlock: string | null) => {
  const disclaimer =
    `Quick note: I'm not a medical provider and I can't diagnose or clinically interpret labs. ` +
    `I can explain what this test generally means using reputable public references, and help you track patterns in Femiora ` +
    `so you can discuss it clearly with a licensed clinician.`;

  const base = [
    `LAB LITERACY MODE (USER-INITIATED ONLY)`,
    `- Never ask the user to obtain labs or upload lab results.`,
    `- Only activate if the user shares results or asks what a test/result means.`,
    `- Lead with this disclaimer in the first 2 sentences: ${disclaimer}`,
    `- Explain what the test generally measures and common reasons it's ordered.`,
    `- Explain variability/limits; reproductive hormones can fluctuate and a single test often cannot confirm perimenopause/menopause.`,
    `- Never confirm a diagnosis from labs.`,
    `- Ask at most ONE clarifying question if needed: test name, value, units, reference range.`,
    `- If sources are provided, cite them inline like [S1], [S2], and end with a "Sources:" list.`,
    `- If sources are NOT provided, do NOT claim web research; keep it high-level.`,
  ].join('\n');

  if (!sourcesBlock) return base + `\n\nNO_SOURCES_AVAILABLE`;
  return base + `\n\nSOURCES:\n` + sourcesBlock;
};

// ─── Agentic tool definitions (Claude tool use format) ────────────────────────

const ORA_TOOLS = [
  {
    name: 'suggest_action',
    description:
      'Suggest one concrete action the user can take inside Femiora right now. ' +
      'Always call this at the end of your response unless it is an emergency.',
    input_schema: {
      type: 'object' as const,
      properties: {
        type: {
          type: 'string',
          enum: ['log_entry', 'view_patterns', 'view_journal', 'view_cycles', 'export_summary'],
          description: 'Which Femiora feature to direct the user toward.',
        },
        label: {
          type: 'string',
          description: 'Short button label shown to the user (≤ 28 characters).',
        },
        reason: {
          type: 'string',
          description: 'One sentence (plain language) explaining why this step is relevant right now.',
        },
      },
      required: ['type', 'label', 'reason'],
    },
  },
  {
    name: 'reference_log',
    description:
      'Cite a specific log entry when making a pattern observation. ' +
      'Use this when grounding a statement in a concrete data point.',
    input_schema: {
      type: 'object' as const,
      properties: {
        date: { type: 'string', description: 'YYYY-MM-DD' },
        observation: { type: 'string', description: 'What was notable about this entry (≤ 80 chars).' },
      },
      required: ['date', 'observation'],
    },
  },
];

// ─── Utilities ────────────────────────────────────────────────────────────────

type ClientMsg = { role: 'user' | 'model'; text: string };

const looksLikeLabIntent = (text: string) => {
  const t = text.toLowerCase();
  const keywords = [
    'fsh', 'lh', 'estradiol', 'e2', 'progesterone', 'tsh', 't3', 't4', 'thyroid',
    'a1c', 'hemoglobin a1c', 'ferritin', 'cbc', 'cmp', 'lipid panel', 'vitamin d', 'b12',
    'insulin', 'cortisol', 'prolactin', 'reference range', 'lab result', 'bloodwork', 'blood work',
  ];
  const phrases = ['what does this mean', 'is this normal', 'interpret my results'];
  return keywords.some(k => t.includes(k)) || phrases.some(p => t.includes(p));
};

const mapHistory = (history: ClientMsg[]) =>
  (Array.isArray(history) ? history.slice(-20) : [])
    .filter(m => typeof m?.text === 'string' && m.text.trim().length > 0)
    .map(m => ({ role: m.role === 'user' ? 'user' : 'assistant', content: m.text }));

type TavilyResult = { title?: string; url?: string; content?: string };
type TavilyResponse = { results?: TavilyResult[] };

const tavilySearch = async (query: string): Promise<{ sourcesBlock: string } | null> => {
  const apiKey = process.env.TAVILY_API_KEY?.trim();
  if (!apiKey) return null;

  const resp = await fetch('https://api.tavily.com/search', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${apiKey}` },
    body: JSON.stringify({
      query,
      search_depth: 'basic',
      max_results: 5,
      include_answer: false,
      include_raw_content: false,
      include_domains: ['acog.org', 'mayoclinic.org', 'clevelandclinic.org', 'medlineplus.gov', 'nih.gov', 'nhs.uk', 'nice.org.uk'],
    }),
  });

  if (!resp.ok) return null;
  const data = (await resp.json()) as TavilyResponse;
  const results = (data.results ?? [])
    .slice(0, 5)
    .map((r, i) => {
      const title = r.title?.trim() ?? '';
      const url = r.url?.trim() ?? '';
      const snippet = (r.content ?? '').trim().slice(0, 500);
      return title && url ? { id: `S${i + 1}`, title, url, snippet } : null;
    })
    .filter(Boolean) as Array<{ id: string; title: string; url: string; snippet: string }>;

  if (results.length === 0) return null;
  const sourcesBlock = results.map(s => `${s.id} | ${s.title} | ${s.url}\nSnippet: ${s.snippet}`).join('\n\n');
  return { sourcesBlock };
};

// ─── Route ────────────────────────────────────────────────────────────────────

router.post('/chat', async (req: Request, res: Response) => {
  const OPENROUTER_API_KEY = process.env.OPENROUTER_API_KEY?.trim();
  if (!OPENROUTER_API_KEY) {
    return res.status(500).json({ error: 'AI service is not configured.' });
  }

  const message = typeof req.body?.message === 'string' ? req.body.message.trim() : '';
  if (!message) return res.status(400).json({ error: 'Message is required.' });
  if (message.length > 6000) return res.status(400).json({ error: 'Message too long (max 6000 characters).' });

  const history: ClientMsg[] = Array.isArray(req.body?.history) ? req.body.history : [];
  const recentLogs: unknown[] = Array.isArray(req.body?.recentLogs) ? req.body.recentLogs : [];

  // Enrich with user context from DB
  const userId = (req as any).userId as string;
  let userCtx: UserCtx = {
    name: 'there',
    tier: 'free',
    streak: 0,
    totalLogs: recentLogs.length,
    focusAreas: [],
    accountAgeDays: 0,
    hasCycles: false,
  };

  try {
    const [user, logCount, cycleCount] = await Promise.all([
      db.query.users.findFirst({ where: eq(schema.users.id, userId) }),
      db.query.logs.findMany({ where: eq(schema.logs.userId, userId) }).then(r => r.length),
      db.query.cycles.findMany({ where: eq(schema.cycles.userId, userId) }).then(r => r.length),
    ]);

    if (user) {
      const ageDays = Math.floor((Date.now() - new Date(user.createdAt).getTime()) / 86_400_000);
      userCtx = {
        name: user.settings?.name ?? 'there',
        tier: user.tier,
        streak: user.currentStreak,
        totalLogs: logCount,
        focusAreas: user.settings?.focusAreas ?? [],
        accountAgeDays: ageDays,
        hasCycles: cycleCount > 0,
      };
    }
  } catch {
    // Non-fatal — continue with defaults
  }

  const isLab = looksLikeLabIntent(message);
  let sourcesBlock: string | null = null;
  if (isLab && process.env.TAVILY_API_KEY) {
    const tavily = await tavilySearch(`Explain this lab test in general terms: ${message}`).catch(() => null);
    sourcesBlock = tavily?.sourcesBlock ?? null;
  }

  const model = process.env.OPENROUTER_MODEL?.trim() || 'anthropic/claude-sonnet-4-6';
  const appUrl = process.env.APP_URL?.trim() || 'https://femiora.app';
  const appTitle = process.env.APP_TITLE?.trim() || 'Femiora';

  const messages: Array<{ role: string; content: string }> = [
    { role: 'system', content: ORA_SYSTEM(userCtx, recentLogs) },
    ...(isLab ? [{ role: 'system', content: LAB_ADDENDUM(sourcesBlock) }] : []),
    ...mapHistory(history),
    { role: 'user', content: message },
  ];

  // Set SSE headers
  res.status(200);
  res.setHeader('Content-Type', 'text/event-stream; charset=utf-8');
  res.setHeader('Cache-Control', 'no-cache, no-transform');
  res.setHeader('Connection', 'keep-alive');
  res.setHeader('X-Accel-Buffering', 'no'); // disable Nginx buffering
  res.flushHeaders?.();

  const ac = new AbortController();
  req.on('close', () => ac.abort());

  let upstream: Response | undefined;
  try {
    upstream = await fetch('https://openrouter.ai/api/v1/chat/completions', {
      method: 'POST',
      signal: ac.signal,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${OPENROUTER_API_KEY}`,
        'HTTP-Referer': appUrl,
        'X-Title': appTitle,
      },
      body: JSON.stringify({
        model,
        messages,
        tools: ORA_TOOLS,
        tool_choice: 'auto',
        temperature: 0.2,
        stream: true,
      }),
    }) as any;
  } catch (err) {
    if (!res.headersSent) return res.status(502).json({ error: 'Could not reach AI service.' });
    sse(res, { t: 'd', c: '\n\n[Ora could not connect. Please try again.]' });
    sse(res, { t: 'done' });
    res.end();
    return;
  }

  if (!upstream || !(upstream as any).ok || !(upstream as any).body) {
    sse(res, { t: 'd', c: 'Ora hit a network issue. Please try again.' });
    sse(res, { t: 'done' });
    res.end();
    return;
  }

  // Parse the SSE stream from OpenRouter
  const reader = (upstream as any).body.getReader();
  const decoder = new TextDecoder('utf-8');
  let buf = '';

  // Accumulate tool calls across chunks
  type ToolCallAccum = { name: string; args: string };
  const toolCalls: Map<number, ToolCallAccum> = new Map();

  try {
    while (true) {
      const { value, done } = await reader.read();
      if (done) break;

      buf += decoder.decode(value, { stream: true });
      const lines = buf.split('\n');
      buf = lines.pop() ?? '';

      for (const line of lines) {
        const trimmed = line.trim();
        if (!trimmed.startsWith('data:')) continue;
        const data = trimmed.slice(5).trim();
        if (!data || data === '[DONE]') continue;

        let json: any;
        try { json = JSON.parse(data); } catch { continue; }

        const delta = json?.choices?.[0]?.delta;
        if (!delta) continue;

        // Text content
        if (typeof delta.content === 'string' && delta.content.length > 0) {
          sse(res, { t: 'd', c: delta.content });
        }

        // Tool call accumulation
        if (Array.isArray(delta.tool_calls)) {
          for (const tc of delta.tool_calls) {
            const idx: number = tc.index ?? 0;
            if (!toolCalls.has(idx)) {
              toolCalls.set(idx, { name: tc.function?.name ?? '', args: '' });
            }
            const accum = toolCalls.get(idx)!;
            if (tc.function?.name) accum.name = tc.function.name;
            if (tc.function?.arguments) accum.args += tc.function.arguments;
          }
        }

        // Finish reason — stream done
        const finishReason = json?.choices?.[0]?.finish_reason;
        if (finishReason === 'stop' || finishReason === 'tool_calls') {
          // Emit any accumulated tool call actions
          for (const [, accum] of toolCalls) {
            if (accum.name === 'suggest_action') {
              try {
                const payload = JSON.parse(accum.args) as OraAction;
                sse(res, { t: 'action', payload });
              } catch { /* malformed tool args */ }
            }
            // reference_log is purely for model grounding; no client event needed
          }
        }
      }
    }
  } catch (err: any) {
    if (err?.name !== 'AbortError') {
      console.error('[ora] stream error', err);
      sse(res, { t: 'd', c: '\n\n[Connection interrupted. Please try again.]' });
    }
  }

  sse(res, { t: 'done' });
  res.end();
});

export default router;
