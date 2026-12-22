import { setMetricsCache } from '../lib/metrics-cache.js';

const researcherId = 'PAV-3898-2025';

export default async function reviews(req, res) {
    if (req.method !== 'GET') {
        res.setHeader('Allow', 'GET');
        return res.status(405).json({ error: 'Method not allowed' });
    }

    const key = process.env.WOS_RESEARCHER_API_KEY;
    if (!key) {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(204).end();
    }

    const url = new URL(`https://api.clarivate.com/apis/wos-researcher/researchers/${researcherId}/peer-reviews`);
    url.searchParams.set('reviewType', 'pre');

    try {
        const response = await fetch(url, {
            headers: { 'X-ApiKey': key, Accept: 'application/json' },
            signal: AbortSignal.timeout(5500)
        });
        if (!response.ok) throw new Error('Web of Science unavailable');

        const { metadata } = await response.json();
        const reviewRecords = metadata?.total;
        if (!Number.isSafeInteger(reviewRecords) || reviewRecords < 0) {
            throw new Error('Web of Science total missing');
        }

        setMetricsCache(res);
        return res.status(200).json({ reviewRecords, updatedAt: new Date().toISOString() });
    } catch {
        res.setHeader('Cache-Control', 'no-store');
        return res.status(503).json({ error: 'Web of Science metrics unavailable' });
    }
}
