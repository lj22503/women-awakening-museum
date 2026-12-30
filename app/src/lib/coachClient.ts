export type CoachMode = 'coach' | 'advisor';

export type ByokProvider = 'gemini' | 'openai';

export interface ByokConfig {
  provider: ByokProvider;
  apiKey: string;
  model?: string;
  /** Optional custom OpenAI-compatible base URL (e.g. https://api.openai.com/v1) */
  endpoint?: string;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  content: string;
}

export interface MatchedFigureContext {
  id?: string;
  name: string;
  mbti?: string;
  bio?: string;
  verifiedHighlight?: string;
}

export interface SendCoachRequest {
  message: string;
  mode: CoachMode;
  mbti: string;
  lang: 'zh' | 'en';
  history?: ChatTurn[];
  matchedFigures?: MatchedFigureContext[];
}

export interface SendCoachResponse {
  reply: string;
  source: 'byok-gemini' | 'byok-openai' | 'server-docent';
  groundedFigures: string[];
}

export interface ByokStatus {
  armed: boolean;
  provider: ByokProvider | null;
  model: string | null;
  endpoint: string | null;
}

/**
 * Strictly memory-only BYOK store.
 * NEVER persists API keys to localStorage, sessionStorage, cookies, or any server.
 * Refreshing or closing the tab immediately wipes this reference.
 */
let memoryByokConfig: ByokConfig | null = null;

const DEFAULT_GEMINI_MODEL = 'gemini-2.5-flash';
const DEFAULT_OPENAI_MODEL = 'gpt-4o-mini';
const DEFAULT_OPENAI_ENDPOINT = 'https://api.openai.com/v1';

export function setByokKey(config: ByokConfig): ByokStatus {
  const trimmedKey = config.apiKey.trim();
  if (!trimmedKey) {
    memoryByokConfig = null;
    return getByokStatus();
  }

  memoryByokConfig = {
    provider: config.provider,
    apiKey: trimmedKey,
    model: config.model?.trim() || undefined,
    endpoint: config.endpoint?.trim().replace(/\/+$/, '') || undefined,
  };
  return getByokStatus();
}

export function getByokStatus(): ByokStatus {
  if (!memoryByokConfig) {
    return { armed: false, provider: null, model: null, endpoint: null };
  }
  return {
    armed: true,
    provider: memoryByokConfig.provider,
    model:
      memoryByokConfig.model ||
      (memoryByokConfig.provider === 'gemini' ? DEFAULT_GEMINI_MODEL : DEFAULT_OPENAI_MODEL),
    endpoint:
      memoryByokConfig.provider === 'openai'
        ? memoryByokConfig.endpoint || DEFAULT_OPENAI_ENDPOINT
        : 'https://generativelanguage.googleapis.com',
  };
}

export function clearByokKey(): void {
  memoryByokConfig = null;
}

function buildSystemInstruction(req: SendCoachRequest): string {
  const figuresText =
    req.matchedFigures && req.matchedFigures.length > 0
      ? req.matchedFigures
          .slice(0, 5)
          .map(
            (fig, idx) =>
              `${idx + 1}. ${fig.name}${fig.mbti ? ` (${fig.mbti})` : ''}${fig.bio ? ` — ${fig.bio}` : ''}${
                fig.verifiedHighlight ? ` | Verified context: ${fig.verifiedHighlight}` : ''
              }`
          )
          .join('\n')
      : '(No specific museum figure passed; stay grounded in general coaching principles.)';

  const modeRules =
    req.mode === 'coach'
      ? req.lang === 'zh'
        ? '教练模式（Coach）：保持温和而锐利的编辑部书信语感，先共情一句话，再指出对方可能的思维盲区，最后只提出 1 个能帮对方自己想清楚的好问题。避免直接给出一长串说教清单。'
        : 'Coach mode: keep a warm, lucid editorial tone. Reflect briefly, name one possible blind spot, and end with exactly 1 sharp reflective question instead of a prescriptive checklist.'
      : req.lang === 'zh'
      ? '顾问模式（Advisor）：提供具体、可执行、低摩擦的 2–3 条行动建议，每条给出清晰的衡量标准或第一步动作，语气克制真诚。'
      : 'Advisor mode: provide 2–3 concrete, low-friction actions with clear next steps in a calm, candid tone.';

  const safetyRules =
    req.lang === 'zh'
      ? '严格禁止编造历史人物原话、虚构名言或伪造年份细节；仅可引用下方「馆藏参考」中明确提供的事实，若不确定请直接说明。'
      : 'STRICTLY FORBIDDEN: do NOT fabricate historical quotes, invent citations, or make up biographical dates. Only reference facts explicitly provided below.';

  return [
    `You are the ${req.mbti} Awakening Museum Docent & Companion.`,
    `Language: ${req.lang === 'zh' ? 'Simplified Chinese' : 'English'}.`,
    modeRules,
    safetyRules,
    '',
    'Grounded Museum Figures:',
    figuresText,
  ].join('\n');
}

async function callGeminiDirect(
  config: ByokConfig,
  req: SendCoachRequest
): Promise<SendCoachResponse> {
  const model = config.model || DEFAULT_GEMINI_MODEL;
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
    model
  )}:generateContent?key=${encodeURIComponent(config.apiKey)}`;

  const contents = [
    ...(req.history || []).slice(-8).map((turn) => ({
      role: turn.role === 'assistant' ? 'model' : 'user',
      parts: [{ text: turn.content }],
    })),
    { role: 'user', parts: [{ text: req.message }] },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      system_instruction: { parts: [{ text: buildSystemInstruction(req) }] },
      contents,
      generationConfig: { temperature: 0.7, maxOutputTokens: 700 },
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Gemini BYOK request failed (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
  };

  const reply =
    data.candidates?.[0]?.content?.parts
      ?.map((part) => part.text || '')
      .join('')
      .trim() || '';

  if (!reply) {
    throw new Error('Gemini returned an empty reply.');
  }

  return {
    reply,
    source: 'byok-gemini',
    groundedFigures: (req.matchedFigures || []).slice(0, 5).map((f) => f.name),
  };
}

async function callOpenAiDirect(
  config: ByokConfig,
  req: SendCoachRequest
): Promise<SendCoachResponse> {
  const baseUrl = (config.endpoint || DEFAULT_OPENAI_ENDPOINT).replace(/\/+$/, '');
  const model = config.model || DEFAULT_OPENAI_MODEL;
  const url = `${baseUrl}/chat/completions`;

  const messages = [
    { role: 'system', content: buildSystemInstruction(req) },
    ...(req.history || []).slice(-8).map((turn) => ({
      role: turn.role,
      content: turn.content,
    })),
    { role: 'user', content: req.message },
  ];

  const response = await fetch(url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${config.apiKey}`,
    },
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.7,
      max_tokens: 700,
    }),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`OpenAI-compatible BYOK request failed (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };

  const reply = data.choices?.[0]?.message?.content?.trim() || '';
  if (!reply) {
    throw new Error('Provider returned an empty reply.');
  }

  return {
    reply,
    source: 'byok-openai',
    groundedFigures: (req.matchedFigures || []).slice(0, 5).map((f) => f.name),
  };
}

async function callServerDocent(req: SendCoachRequest): Promise<SendCoachResponse> {
  const response = await fetch('/api/docent', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(req),
  });

  if (!response.ok) {
    const errText = await response.text().catch(() => '');
    throw new Error(`Docent API failed (${response.status}): ${errText.slice(0, 180)}`);
  }

  const data = (await response.json()) as {
    reply: string;
    groundedFigures?: string[];
  };

  return {
    reply: data.reply,
    source: 'server-docent',
    groundedFigures: data.groundedFigures || [],
  };
}

/**
 * Sends a turn to either the visitor's memory-only BYOK provider directly from
 * the browser, or falls back to the museum's `/api/docent` serverless endpoint.
 */
export async function sendCoachMessage(req: SendCoachRequest): Promise<SendCoachResponse> {
  if (memoryByokConfig) {
    if (memoryByokConfig.provider === 'gemini') {
      return callGeminiDirect(memoryByokConfig, req);
    }
    return callOpenAiDirect(memoryByokConfig, req);
  }
  return callServerDocent(req);
}
