import { setMetricsCache } from '../lib/metrics-cache.js';

const authorId = '5-SoP5gAAAAJ';

function getMetric(table, key) {
    const entry = table.find((row) => row[key]);
    const value = entry?.[key].all;
    if (value === null || value === '' || value === undefined) return undefined;
    const count = Number(value);
    return Number.isSafeInteger(count) && count >= 0 ? count : undefined;
}

export default async function scholar(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'Method not allowed' });
    }
    const key = process.env.SERPAPI_API_KEY;
    if (!key) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(204).end();
    }

    const url = new URL('https://serpapi.com/search.json');
    url.search = new URLSearchParams({
        engine: 'google_scholar_author', author_id: authorId, hl: 'en', num: '100', sort: 'pubdate', api_key: key
    }).toString();

    try {
        const response = await fetch(url, { signal: AbortSignal.timeout(5500) });
        if (!response.ok) throw new Error('Scholar provider unavailable');
        const payload = await response.json();
        const table = payload.cited_by?.table;
        if (!Array.isArray(table) || payload.error) throw new Error('Invalid Scholar response');

        const citations = getMetric(table, 'citations');
        const hIndex = getMetric(table, 'h_index') ?? getMetric(table, 'indice_h');
        const i10Index = getMetric(table, 'i10_index') ?? getMetric(table, 'indice_i10');
        if ([citations, hIndex, i10Index].some((value) => value === undefined)) {
            throw new Error('Missing Scholar metrics');
        }

        const works = [];
        for (const record of (Array.isArray(payload.articles) ? payload.articles : [])) {
            if (typeof record.title !== 'string' || typeof record.citation_id !== 'string' ||
                !record.citation_id.startsWith(authorId + ':')) continue;
            const articleUrl = new URL('https://scholar.google.com/citations');
            articleUrl.search = new URLSearchParams({ view_op: 'view_citation', user: authorId, citation_for_view: record.citation_id }).toString();
            const rawCount = record.cited_by?.value;
            const citations = typeof rawCount === 'number' || /^\d+$/.test(String(rawCount)) ? Number(rawCount) : null;
            works.push({
                title: record.title,
                year: /^\d{4}$/.test(record.year) ? String(record.year) : '',
                url: articleUrl.href,
                citations: Number.isSafeInteger(citations) && citations >= 0 ? citations : null
            });
        }

        setMetricsCache(res);
        return res.status(200).json({ updatedAt: new Date().toISOString(), citations, hIndex, i10Index, works });
    } catch {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ error: 'Scholar snapshot unavailable' });
    }
}
