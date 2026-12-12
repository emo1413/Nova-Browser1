import express from 'express';
import dns from 'node:dns/promises';
import net from 'node:net';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === 'production';

// Known tracker/analytics patterns for Nova Shield inspection
const TRACKER_PATTERNS = [
  'googletagmanager.com',
  'google-analytics.com',
  'doubleclick.net',
  'connect.facebook.net',
  'facebook.com/tr',
  'analytics.tiktok.com',
  'hotjar.com',
  'segment.com',
  'mixpanel.com',
  'clarity.ms',
  'adservice.google',
  'googlesyndication.com',
  'taboola.com',
  'outbrain.com',
  'criteo.com',
  'scorecardresearch.com',
];

function isPrivateIPv4(ip: string): boolean {
  const parts = ip.split('.').map(Number);
  if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
    return true;
  }
  const [a, b] = parts;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true;
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  if (a === 198 && (b === 18 || b === 19)) return true; // Benchmark
  if (a >= 224) return true; // Multicast / reserved
  return false;
}

function isPrivateIPv6(ip: string): boolean {
  const normalized = ip.toLowerCase();
  if (normalized === '::1' || normalized === '::') return true;
  if (normalized.startsWith('fc') || normalized.startsWith('fd')) return true; // Unique local
  if (normalized.startsWith('fe8') || normalized.startsWith('fe9') || normalized.startsWith('fea') || normalized.startsWith('feb')) {
    return true; // Link-local
  }
  if (normalized.startsWith('::ffff:')) {
    const mapped = normalized.slice(7);
    if (net.isIPv4(mapped)) return isPrivateIPv4(mapped);
    return true;
  }
  return false;
}

function isPrivateIp(ip: string): boolean {
  const family = net.isIP(ip);
  if (family === 4) return isPrivateIPv4(ip);
  if (family === 6) return isPrivateIPv6(ip);
  return true;
}

async function assertSafeExternalUrl(rawUrl: string): Promise<URL> {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl);
  } catch {
    throw new Error('Geçersiz URL formatı.');
  }

  if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
    throw new Error('Yalnızca http ve https protokolleri desteklenir.');
  }

  if (parsed.username || parsed.password) {
    throw new Error('URL içinde kimlik bilgisi kullanılamaz.');
  }

  const host = parsed.hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (
    !host ||
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    host === 'metadata.google.internal'
  ) {
    throw new Error('Yerel veya özel ağ adreslerine erişim engellendi.');
  }

  if (net.isIP(host)) {
    if (isPrivateIp(host)) {
      throw new Error('Özel IP adreslerine erişim engellendi.');
    }
    return parsed;
  }

  let records: { address: string; family: number }[];
  try {
    records = await dns.lookup(host, { all: true });
  } catch {
    throw new Error('Alan adı çözümlenemedi.');
  }

  if (!records.length || records.some((r) => isPrivateIp(r.address))) {
    throw new Error('Hedef adres güvenli genel ağ dışında.');
  }

  return parsed;
}

function decodeHtmlEntities(text: string): string {
  return text
    .replace(/&nbsp;/gi, ' ')
    .replace(/&amp;/gi, '&')
    .replace(/&lt;/gi, '<')
    .replace(/&gt;/gi, '>')
    .replace(/&quot;/gi, '"')
    .replace(/&#39;/gi, "'")
    .replace(/&apos;/gi, "'")
    .replace(/&#(\d+);/g, (_, num) => {
      const code = Number(num);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/&#x([0-9a-f]+);/gi, (_, hex) => {
      const code = parseInt(hex, 16);
      return Number.isFinite(code) && code > 0 && code < 0x10ffff ? String.fromCodePoint(code) : '';
    })
    .replace(/\s+/g, ' ')
    .trim();
}

function stripTags(html: string): string {
  return decodeHtmlEntities(html.replace(/<[^>]+>/g, ' '));
}

function parseSafePageData(html: string, finalUrl: string, headers: Headers) {
  const baseUrl = new URL(finalUrl);

  // Detect trackers referenced in markup
  const lowerHtml = html.toLowerCase();
  const detectedTrackers = TRACKER_PATTERNS.filter((pattern) => lowerHtml.includes(pattern));

  // Extract title
  const titleMatch = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i);
  const title = titleMatch ? stripTags(titleMatch[1]).slice(0, 200) : baseUrl.hostname;

  // Extract meta tags safely
  const metaTags: { name: string; content: string }[] = [];
  const metaRegex = /<meta\s+([^>]*?)>/gi;
  let metaMatch: RegExpExecArray | null;
  let description = '';
  let ogImage = '';

  while ((metaMatch = metaRegex.exec(html)) !== null && metaTags.length < 30) {
    const attrs = metaMatch[1];
    const nameMatch = attrs.match(/(?:name|property)\s*=\s*["']([^"']+)["']/i);
    const contentMatch = attrs.match(/content\s*=\s*["']([^"']+)["']/i);
    if (nameMatch && contentMatch) {
      const name = decodeHtmlEntities(nameMatch[1]).slice(0, 80);
      const content = decodeHtmlEntities(contentMatch[1]).slice(0, 400);
      metaTags.push({ name, content });
      if ((name.toLowerCase() === 'description' || name.toLowerCase() === 'og:description') && !description) {
        description = content;
      }
      if (name.toLowerCase() === 'og:image' && !ogImage) {
        try {
          const resolvedImg = new URL(content, baseUrl);
          if (resolvedImg.protocol === 'http:' || resolvedImg.protocol === 'https:') {
            ogImage = resolvedImg.toString();
          }
        } catch {
          // ignore malformed og:image
        }
      }
    }
  }

  // Strip non-content sections before reading prose
  const cleanBody = html
    .replace(/<script[\s\S]*?<\/script>/gi, ' ')
    .replace(/<style[\s\S]*?<\/style>/gi, ' ')
    .replace(/<noscript[\s\S]*?<\/noscript>/gi, ' ')
    .replace(/<svg[\s\S]*?<\/svg>/gi, ' ')
    .replace(/<nav[\s\S]*?<\/nav>/gi, ' ')
    .replace(/<footer[\s\S]*?<\/footer>/gi, ' ');

  // Extract headings
  const headings: { level: number; text: string }[] = [];
  const headingRegex = /<h([1-3])[^>]*>([\s\S]*?)<\/h\1>/gi;
  let hMatch: RegExpExecArray | null;
  while ((hMatch = headingRegex.exec(cleanBody)) !== null && headings.length < 24) {
    const text = stripTags(hMatch[2]);
    if (text.length >= 2 && text.length <= 240) {
      headings.push({ level: Number(hMatch[1]), text });
    }
  }

  // Extract structured reader paragraphs
  const paragraphs: string[] = [];
  const pRegex = /<(?:p|li|blockquote)[^>]*>([\s\S]*?)<\/(?:p|li|blockquote)>/gi;
  let pMatch: RegExpExecArray | null;
  const seenParagraphs = new Set<string>();
  while ((pMatch = pRegex.exec(cleanBody)) !== null && paragraphs.length < 40) {
    const text = stripTags(pMatch[1]);
    if (text.length >= 35 && text.length <= 1200 && !seenParagraphs.has(text)) {
      seenParagraphs.add(text);
      paragraphs.push(text);
    }
  }

  // Extract safe http/https links
  const links: { text: string; url: string }[] = [];
  const linkRegex = /<a\s+[^>]*href\s*=\s*["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  let lMatch: RegExpExecArray | null;
  const seenLinks = new Set<string>();
  while ((lMatch = linkRegex.exec(cleanBody)) !== null && links.length < 30) {
    const rawHref = lMatch[1].trim();
    const linkText = stripTags(lMatch[2]).slice(0, 120);
    if (!linkText || linkText.length < 2) continue;
    try {
      const resolved = new URL(rawHref, baseUrl);
      if ((resolved.protocol === 'http:' || resolved.protocol === 'https:') && !seenLinks.has(resolved.toString())) {
        seenLinks.add(resolved.toString());
        links.push({ text: linkText, url: resolved.toString() });
      }
    } catch {
      // ignore invalid URLs
    }
  }

  // Check iframe compatibility headers
  const xfo = (headers.get('x-frame-options') || '').toLowerCase();
  const csp = (headers.get('content-security-policy') || '').toLowerCase();
  const cspBlocksFrame =
    csp.includes('frame-ancestors') &&
    !csp.includes('frame-ancestors *') &&
    (csp.includes("frame-ancestors 'none'") || csp.includes("frame-ancestors 'self'") || csp.includes('frame-ancestors https:'));
  const frameAllowed = !(xfo.includes('deny') || xfo.includes('sameorigin') || cspBlocksFrame);

  const safeHeaders: Record<string, string> = {};
  const inspectHeaders = [
    'content-type',
    'server',
    'cache-control',
    'x-frame-options',
    'strict-transport-security',
    'content-security-policy',
    'content-encoding',
  ];
  for (const key of inspectHeaders) {
    const value = headers.get(key);
    if (value) safeHeaders[key] = value.slice(0, 260);
  }

  return {
    title,
    description,
    ogImage,
    finalUrl,
    hostname: baseUrl.hostname,
    protocol: baseUrl.protocol,
    headings,
    paragraphs,
    links,
    metaTags,
    detectedTrackers,
    frameAllowed,
    headers: safeHeaders,
  };
}

async function fetchWithSafeRedirects(initialUrl: URL, maxRedirects = 3) {
  let currentUrl = initialUrl;

  for (let hop = 0; hop <= maxRedirects; hop++) {
    const response = await fetch(currentUrl.toString(), {
      method: 'GET',
      redirect: 'manual',
      signal: AbortSignal.timeout(8000),
      headers: {
        'User-Agent':
          'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) NovaBrowser/134.0.0.0 Chrome/134.0.0.0 Safari/537.36',
        Accept: 'text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8',
        'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8,en;q=0.7',
      },
    });

    if (response.status >= 300 && response.status < 400) {
      const location = response.headers.get('location');
      if (!location || hop === maxRedirects) {
        return { response, finalUrl: currentUrl.toString() };
      }
      const nextUrl = new URL(location, currentUrl);
      currentUrl = await assertSafeExternalUrl(nextUrl.toString());
      continue;
    }

    return { response, finalUrl: currentUrl.toString() };
  }

  throw new Error('Çok fazla yönlendirme.');
}

async function readBoundedText(response: Response, maxBytes = 1_500_000): Promise<{ text: string; bytes: number }> {
  const reader = response.body?.getReader();
  if (!reader) {
    const text = await response.text();
    return { text: text.slice(0, maxBytes), bytes: Buffer.byteLength(text, 'utf8') };
  }

  const chunks: Uint8Array[] = [];
  let total = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (!value) continue;
    if (total + value.byteLength > maxBytes) {
      chunks.push(value.subarray(0, maxBytes - total));
      total = maxBytes;
      await reader.cancel();
      break;
    }
    chunks.push(value);
    total += value.byteLength;
  }

  const combined = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    combined.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return {
    text: new TextDecoder('utf-8', { fatal: false }).decode(combined),
    bytes: total,
  };
}

async function createServer() {
  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '100kb' }));

  // Safe web page reader & metadata inspector
  app.get('/api/fetch-page', async (req, res) => {
    const rawUrl = typeof req.query.url === 'string' ? req.query.url.trim() : '';
    if (!rawUrl || rawUrl.length > 2048) {
      res.status(400).json({ error: 'Geçerli bir URL girin.' });
      return;
    }

    const startedAt = Date.now();
    try {
      const safeUrl = await assertSafeExternalUrl(rawUrl);
      const { response, finalUrl } = await fetchWithSafeRedirects(safeUrl);
      const contentType = response.headers.get('content-type') || 'text/html';
      const { text, bytes } = await readBoundedText(response);
      const durationMs = Date.now() - startedAt;

      if (!contentType.toLowerCase().includes('html') && !contentType.toLowerCase().includes('xml')) {
        res.json({
          title: new URL(finalUrl).hostname,
          description: `İçerik türü: ${contentType}`,
          finalUrl,
          hostname: new URL(finalUrl).hostname,
          protocol: new URL(finalUrl).protocol,
          headings: [],
          paragraphs: [text.slice(0, 2000)],
          links: [],
          metaTags: [],
          detectedTrackers: [],
          frameAllowed: true,
          headers: { 'content-type': contentType },
          status: response.status,
          statusText: response.statusText || 'OK',
          bytes,
          durationMs,
        });
        return;
      }

      const parsed = parseSafePageData(text, finalUrl, response.headers);
      res.json({
        ...parsed,
        status: response.status,
        statusText: response.statusText || 'OK',
        bytes,
        durationMs,
      });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Sayfa alınırken bir hata oluştu.';
      res.status(422).json({ error: message, durationMs: Date.now() - startedAt });
    }
  });

  // Allowlisted web & Wikipedia search endpoint
  app.get('/api/search', async (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 240) : '';
    const engine = typeof req.query.engine === 'string' ? req.query.engine.toLowerCase() : 'duckduckgo';

    if (!q) {
      res.status(400).json({ error: 'Arama sorgusu boş olamaz.' });
      return;
    }

    const startedAt = Date.now();
    const results: { title: string; url: string; snippet: string; domain: string; source: string }[] = [];

    try {
      // 1. Wikipedia Turkish + English live OpenSearch / Search API (allowlisted host)
      const wikiPromise = fetch(
        `https://tr.wikipedia.org/w/api.php?action=query&list=search&srsearch=${encodeURIComponent(q)}&utf8=1&format=json&srlimit=5`,
        {
          signal: AbortSignal.timeout(5000),
          headers: { 'User-Agent': 'NovaBrowser/134.0 (Chromium Research Client)' },
        }
      )
        .then((r) => (r.ok ? r.json() : null))
        .catch(() => null);

      // 2. DuckDuckGo HTML public search (allowlisted host) unless Wikipedia-only requested
      const ddgPromise =
        engine === 'wikipedia'
          ? Promise.resolve(null)
          : fetch(`https://html.duckduckgo.com/html/?q=${encodeURIComponent(q)}`, {
              signal: AbortSignal.timeout(6000),
              headers: {
                'User-Agent':
                  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
                'Accept-Language': 'tr-TR,tr;q=0.9,en-US;q=0.8',
              },
            })
              .then((r) => (r.ok ? r.text() : null))
              .catch(() => null);

      const [wikiData, ddgHtml] = await Promise.all([wikiPromise, ddgPromise]);

      if (ddgHtml) {
        const resultBlockRegex = /<a[^>]+class="result__a"[^>]+href="([^"]+)"[^>]*>([\s\S]*?)<\/a>[\s\S]*?(?:<a[^>]+class="result__snippet"[^>]*>([\s\S]*?)<\/a>)?/gi;
        let match: RegExpExecArray | null;
        while ((match = resultBlockRegex.exec(ddgHtml)) !== null && results.length < 10) {
          let href = decodeHtmlEntities(match[1]);
          if (href.startsWith('//')) href = `https:${href}`;
          // Extract real target from DuckDuckGo redirect uddg param if present
          try {
            const parsedHref = new URL(href);
            const uddg = parsedHref.searchParams.get('uddg');
            if (uddg) href = uddg;
            const finalTarget = new URL(href);
            if (finalTarget.protocol === 'http:' || finalTarget.protocol === 'https:') {
              results.push({
                title: stripTags(match[2]).slice(0, 160),
                url: finalTarget.toString(),
                snippet: stripTags(match[3] || '').slice(0, 320),
                domain: finalTarget.hostname.replace(/^www\./, ''),
                source: 'Web',
              });
            }
          } catch {
            // skip malformed result links
          }
        }
      }

      if (wikiData && Array.isArray(wikiData?.query?.search)) {
        for (const item of wikiData.query.search) {
          const pageTitle = String(item.title || '');
          if (!pageTitle) continue;
          const wikiUrl = `https://tr.wikipedia.org/wiki/${encodeURIComponent(pageTitle.replace(/ /g, '_'))}`;
          if (!results.some((r) => r.url === wikiUrl)) {
            results.push({
              title: `${pageTitle} — Vikipedi`,
              url: wikiUrl,
              snippet: stripTags(String(item.snippet || '')).slice(0, 300),
              domain: 'tr.wikipedia.org',
              source: 'Vikipedi',
            });
          }
        }
      }

      res.json({
        query: q,
        engine,
        results,
        durationMs: Date.now() - startedAt,
      });
    } catch {
      res.status(502).json({
        query: q,
        engine,
        results: [],
        error: 'Arama servisine şu anda ulaşılamadı.',
        durationMs: Date.now() - startedAt,
      });
    }
  });

  if (!IS_PROD) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Nova Browser server listening on http://0.0.0.0:${PORT}`);
  });
}

createServer();
