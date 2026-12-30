export interface DocentRequestBody {
  message?: string;
  mode?: 'coach' | 'advisor';
  mbti?: string;
  lang?: 'zh' | 'en';
  history?: Array<{ role: 'user' | 'assistant'; content: string }>;
  matchedFigures?: Array<{
    id?: string;
    name: string;
    mbti?: string;
    bio?: string;
    verifiedHighlight?: string;
  }>;
}

interface ServerlessRequest {
  method?: string;
  body?: DocentRequestBody | string;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  json: (payload: Record<string, unknown>) => void;
  setHeader: (name: string, value: string) => void;
}

const DEFAULT_MODEL = process.env.GEMINI_MODEL || 'gemini-2.5-flash';

function parseBody(raw: ServerlessRequest['body']): DocentRequestBody {
  if (!raw) return {};
  if (typeof raw === 'string') {
    try {
      return JSON.parse(raw) as DocentRequestBody;
    } catch {
      return {};
    }
  }
  return raw;
}

function buildSystemPrompt(body: DocentRequestBody): string {
  const mode = body.mode === 'advisor' ? 'advisor' : 'coach';
  const lang = body.lang === 'en' ? 'en' : 'zh';
  const mbti = (body.mbti || 'INFJ').toUpperCase().slice(0, 4);
  const figures = (body.matchedFigures || []).slice(0, 5);

  const figureContext =
    figures.length > 0
      ? figures
          .map(
            (fig, index) =>
              `${index + 1}. ${fig.name}${fig.mbti ? ` (${fig.mbti})` : ''}${
                fig.bio ? ` — ${fig.bio}` : ''
              }${fig.verifiedHighlight ? ` | Verified note: ${fig.verifiedHighlight}` : ''}`
          )
          .join('\n')
      : '(No matched figures provided; respond using general reflective coaching principles without inventing historical claims.)';

  const modeRule =
    mode === 'coach'
      ? lang === 'zh'
        ? '教练模式：温和、克制、有编辑部质感。先回应情绪 1 句，指出可能的思维盲区，结尾只问 1 个关键好问题。'
        : 'Coach mode: warm, lucid, editorial tone. Reflect briefly, highlight one possible blind spot, and end with exactly 1 sharp reflective question.'
      : lang === 'zh'
      ? '顾问模式：给出 2–3 条具体、可执行、低摩擦的行动建议，说明第一步怎么验证。'
      : 'Advisor mode: give 2–3 concrete, low-friction actions with a clear first step to test.';

  const groundingRule =
    lang === 'zh'
      ? '【铁律】严格禁止编造历史人物原话、虚构名言、杜撰书名或未经提供的年份细节。只能引用下方「馆藏参考」中给出的事实；如信息不足请如实说明。'
      : '[STRICT RULE] NEVER fabricate historical quotes, invent book titles, or make up dates not present in the context below. If a detail is unavailable, say so honestly.';

  return [
    `You are the Women Awakening Museum online docent (${mbti} lens).`,
    `Respond in ${lang === 'zh' ? 'Simplified Chinese' : 'English'}.`,
    modeRule,
    groundingRule,
    '',
    'Matched Museum Figures (grounding context):',
    figureContext,
  ].join('\n');
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');

  if (req.method !== 'POST') {
    res.status(405).json({ error: 'Method Not Allowed. Use POST.' });
    return;
  }

  // Zero-cost safe launch gate: disabled unless explicitly opted in.
  if (process.env.ENABLE_SERVER_DOCENT !== 'true') {
    res.status(503).json({
      error: 'Server docent is disabled for zero-cost public hosting. Use curated archive responses or arm your own memory-only API key in Scene 05.',
    });
    return;
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    res.status(503).json({
      error: 'Server docent is not configured. Use BYOK mode in the browser.',
    });
    return;
  }

  const body = parseBody(req.body);
  const message = (body.message || '').trim();
  if (!message) {
    res.status(400).json({ error: 'Missing required field: message.' });
    return;
  }

  const history = (body.history || [])
    .filter((turn) => turn && typeof turn.content === 'string' && turn.content.trim().length > 0)
    .slice(-8)
    .map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content.trim() }],
    }));

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    DEFAULT_MODEL
  )}:generateContent?key=${encodeURIComponent(apiKey)}`;

  try {
    const upstream = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: buildSystemPrompt(body) }] },
        contents: [...history, { role: 'user', parts: [{ text: message }] }],
        generationConfig: {
          temperature: 0.7,
          maxOutputTokens: 700,
        },
      }),
    });

    if (!upstream.ok) {
      const detail = await upstream.text().catch(() => '');
      res.status(502).json({
        error: `Upstream Gemini API error (${upstream.status}).`,
        detail: detail.slice(0, 200),
      });
      return;
    }

    const data = (await upstream.json()) as {
      candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
    };

    const reply =
      data.candidates?.[0]?.content?.parts
        ?.map((part) => part.text || '')
        .join('')
        .trim() || '';

    if (!reply) {
      res.status(502).json({ error: 'Empty response from Gemini upstream.' });
      return;
    }

    const groundedFigures = (body.matchedFigures || [])
      .slice(0, 5)
      .map((fig) => fig.name)
      .filter(Boolean);

    res.status(200).json({ reply, groundedFigures });
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Unknown server error';
    res.status(500).json({ error: 'Docent handler failed.', detail: msg });
  }
}
