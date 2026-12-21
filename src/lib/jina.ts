/**
 * Fetch clean Markdown job description from a URL using Jina Reader (r.jina.ai)
 * or via the optional Phase 2 FastAPI backend (/scrape) to avoid CORS issues.
 */
export async function fetchJobDescription(url: string, backendUrl?: string): Promise<string> {
  const trimmed = url.trim();
  if (!trimmed) {
    throw new Error('URL is empty');
  }

  const normalizedUrl = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  // If Phase 2 backend is configured, prefer /scrape to avoid browser CORS blocks
  if (backendUrl && backendUrl.trim()) {
    const base = backendUrl.trim().replace(/\/+$/, '');
    const res = await fetch(`${base}/scrape?url=${encodeURIComponent(normalizedUrl)}`);
    if (!res.ok) {
      throw new Error(`Backend scrape failed (${res.status})`);
    }
    const data = (await res.json()) as { content?: string };
    if (!data.content || data.content.trim().length < 20) {
      throw new Error('Empty content returned from backend scraper');
    }
    return data.content.trim().slice(0, 8000);
  }

  // Phase 1: Direct Jina Reader call from browser
  const jinaUrl = `https://r.jina.ai/${normalizedUrl}`;
  const res = await fetch(jinaUrl, {
    headers: {
      Accept: 'text/plain, text/markdown',
    },
  });

  if (!res.ok) {
    throw new Error(`Jina Reader failed (${res.status})`);
  }

  const text = await res.text();
  if (!text || text.trim().length < 20) {
    throw new Error('Extracted JD is too short or blocked');
  }

  return text.trim().slice(0, 8000);
}
