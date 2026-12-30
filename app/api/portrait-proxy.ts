interface ServerlessRequest {
  method?: string;
  query?: Record<string, string | string[] | undefined>;
  url?: string;
}

interface ServerlessResponse {
  status: (code: number) => ServerlessResponse;
  setHeader: (name: string, value: string) => void;
  send: (body: Buffer | string) => void;
  json: (payload: Record<string, unknown>) => void;
  end: () => void;
}

const ALLOWED_HOSTS = new Set([
  'upload.wikimedia.org',
  'commons.wikimedia.org',
  'www.nobelprize.org',
]);

const UPSTREAM_USER_AGENT =
  'WomenAwakeningMuseum/1.0 (https://awakening.mangofolio.com; lj22503@qq.com)';

function extractTargetUrl(req: ServerlessRequest): string {
  const fromQuery = req.query?.url;
  if (typeof fromQuery === 'string' && fromQuery.trim()) {
    return fromQuery.trim();
  }
  if (Array.isArray(fromQuery) && typeof fromQuery[0] === 'string' && fromQuery[0].trim()) {
    return fromQuery[0].trim();
  }
  if (req.url) {
    try {
      const parsed = new URL(req.url, 'https://awakening.mangofolio.com');
      const raw = parsed.searchParams.get('url');
      if (raw && raw.trim()) return raw.trim();
    } catch {
      return '';
    }
  }
  return '';
}

export default async function handler(
  req: ServerlessRequest,
  res: ServerlessResponse
): Promise<void> {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

  if (req.method === 'OPTIONS') {
    res.status(204).end();
    return;
  }

  if (req.method !== 'GET') {
    res.status(405).json({ error: 'Method Not Allowed. Use GET.' });
    return;
  }

  const rawUrl = extractTargetUrl(req);
  if (!rawUrl) {
    res.status(400).json({ error: 'Missing required query parameter: url' });
    return;
  }

  let parsedUrl: URL;
  try {
    parsedUrl = new URL(rawUrl);
  } catch {
    res.status(400).json({ error: 'Invalid URL format.' });
    return;
  }

  if (parsedUrl.protocol !== 'https:' && parsedUrl.protocol !== 'http:') {
    res.status(403).json({ error: 'Unsupported URL protocol.' });
    return;
  }

  if (!ALLOWED_HOSTS.has(parsedUrl.hostname.toLowerCase())) {
    res.status(403).json({
      error: 'Host not allowed by portrait proxy allowlist.',
    });
    return;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 7500);

  try {
    const upstream = await fetch(parsedUrl.toString(), {
      method: 'GET',
      redirect: 'follow',
      signal: controller.signal,
      headers: {
        'User-Agent': UPSTREAM_USER_AGENT,
        Accept: 'image/avif,image/webp,image/apng,image/*,*/*;q=0.8',
      },
    });

    if (!upstream.ok) {
      res.status(502).json({
        error: `Upstream portrait fetch failed (${upstream.status}).`,
      });
      return;
    }

    const contentType = (upstream.headers.get('content-type') || '').toLowerCase();
    if (!contentType.startsWith('image/')) {
      res.status(415).json({
        error: 'Upstream resource is not an image.',
      });
      return;
    }

    const arrayBuffer = await upstream.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    res.setHeader('Content-Type', contentType);
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Cache-Control', 'public, max-age=604800, s-maxage=604800');
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.status(200).send(buffer);
  } catch (err) {
    const isAbort = err instanceof Error && err.name === 'AbortError';
    res.status(isAbort ? 504 : 502).json({
      error: isAbort ? 'Upstream portrait request timed out.' : 'Portrait proxy fetch failed.',
    });
  } finally {
    clearTimeout(timeoutId);
  }
}
