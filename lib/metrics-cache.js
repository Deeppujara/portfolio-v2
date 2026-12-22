export function setMetricsCache(res) {
    const configured = Number(process.env.METRICS_CACHE_SECONDS);
    const seconds = Number.isInteger(configured) && configured >= 3600 && configured <= 86400
        ? configured : 21600;
    res.setHeader('Cache-Control', 'public, max-age=0');
    res.setHeader('Vercel-CDN-Cache-Control', `public, s-maxage=${seconds}, stale-while-revalidate=3600`);
}
