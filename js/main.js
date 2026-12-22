(function () {
    'use strict';

    const root = document.documentElement;
    const preview = root.hasAttribute('data-portable');
    const menu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');
    const themeToggle = document.getElementById('themeToggle');
    const publishedPortfolio = new URL('https://portfolio-v2-black-zeta.vercel.app/');

    function readPreference(key) {
        try { return localStorage.getItem(key); } catch { return null; }
    }

    function savePreference(key, value) {
        try { localStorage.setItem(key, value); } catch { /* Browser storage is optional. */ }
    }

    function setTheme(dark) {
        root.dataset.theme = dark ? 'dark' : 'light';
        themeToggle.setAttribute('aria-pressed', String(dark));
    }

    setTheme(readPreference('portfolio-theme') === 'dark');
    themeToggle.addEventListener('click', () => {
        setTheme(root.dataset.theme !== 'dark');
        savePreference('portfolio-theme', root.dataset.theme);
    });

    function setMenu(open) {
        menu.classList.toggle('open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    menuToggle.addEventListener('click', () => {
        const open = !menu.classList.contains('open');
        setMenu(open);
        if (open) menu.querySelector('a').focus();
    });
    menu.addEventListener('click', (event) => {
        const link = event.target.closest('a');
        if (!link || !menu.classList.contains('open')) return;
        setMenu(false);
        const destination = document.getElementById(link.hash.slice(1));
        destination.setAttribute('tabindex', '-1');
        destination.focus({ preventScroll: true });
    });
    document.addEventListener('click', (event) => {
        if (!event.target.closest('.nav')) setMenu(false);
    });
    document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && menu.classList.contains('open')) {
            setMenu(false);
            menuToggle.focus();
        }
    });
    const mobile = window.matchMedia('(max-width: 900px)');
    mobile.addEventListener('change', () => setMenu(false));

    document.querySelectorAll('img').forEach((photo) => {
        const source = photo.getAttribute('src');
        const publishedImage = source?.startsWith('./assets/')
            ? new URL(source, publishedPortfolio).href : null;
        const onImageError = () => {
            if (publishedImage && photo.src !== publishedImage) {
                photo.src = publishedImage;
                return;
            }
            photo.hidden = true;
            const caption = photo.parentElement.querySelector('.portrait-fallback');
            if (caption) caption.hidden = false;
        };
        photo.addEventListener('error', onImageError);
        if (photo.complete && !photo.naturalWidth) onImageError();
    });

    document.querySelectorAll('a[href^="#"]').forEach((anchor) => {
        anchor.addEventListener('click', () => {
            const destination = document.getElementById(anchor.hash.slice(1));
            const disclosure = destination?.closest('details');
            if (disclosure) disclosure.open = true;
            if (destination?.hidden && destination.matches('.pub')) {
                document.querySelector('[data-target="pubList"] [data-filter="all"]').click();
            }
        });
    });

    const evidenceSearch = document.getElementById('evidence-search');
    const evidenceRows = Array.from(document.querySelectorAll('#evidence-table tbody tr'));
    const evidenceCount = document.getElementById('evidence-count');

    function searchableText(value) {
        return value.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');
    }

    function updateEvidence() {
        const terms = searchableText(evidenceSearch.value).trim().split(/\s+/);
        let matches = 0;
        for (const row of evidenceRows) {
            const text = searchableText(row.textContent);
            row.hidden = !terms.every((term) => text.includes(term));
            if (!row.hidden) matches += 1;
        }
        evidenceCount.textContent = matches === 1 ? '1 record' : matches + ' records';
    }

    document.getElementById('evidence-controls').hidden = false;
    evidenceSearch.addEventListener('input', updateEvidence);
    updateEvidence();

    function setupFilters() {
        document.querySelectorAll('.filter-group[data-target]').forEach((group) => {
            const list = document.getElementById(group.dataset.target);
            const buttons = Array.from(group.querySelectorAll('.filter-btn'));
            const items = Array.from(list.querySelectorAll('[data-tags]'));
            const matches = (item, filter) => filter === 'all' || item.dataset.tags.split(/\s+/).includes(filter);
            buttons.forEach((button) => {
                const filter = button.dataset.filter;
                const count = button.querySelector('.n');
                if (count) count.textContent = items.filter((item) => matches(item, filter)).length;
                button.addEventListener('click', () => {
                    buttons.forEach((other) => other.setAttribute('aria-pressed', String(button === other)));
                    items.forEach((item) => { item.hidden = !matches(item, filter); });
                });
            });
        });
        updateMetric('storyCount', document.querySelectorAll('.talk-card, .invited-card').length);
    }

    function updateMetric(key, value) {
        if (value === undefined || value === null) return;
        document.querySelectorAll('[data-metric="' + key + '"]').forEach((node) => {
            node.textContent = value;
        });
    }

    function safeHttps(value, host) {
        try {
            const url = new URL(value);
            if (url.protocol === 'https:' && url.hostname === host) return url.href;
        } catch { /* Incomplete links are omitted. */ }
        return null;
    }

    function addLocalStories(stories) {
        const grid = document.getElementById('talksGrid');
        const categories = { conference: 'Conference', research: 'Research', industry: 'Industry', teaching: 'Teaching & outreach' };
        for (const story of [...stories].reverse()) {
            const url = safeHttps(story.url, 'www.linkedin.com');
            if (!url || !story.title || !Object.hasOwn(categories, story.category)) continue;
            if ([...document.links].some((link) => link.href === url)) continue;
            const card = document.createElement('a');
            card.className = 'card card--hover talk-card';
            card.href = url;
            card.target = '_blank';
            card.rel = 'noopener noreferrer';
            card.dataset.tags = story.category;
            const body = document.createElement('div');
            body.className = 'talk-body';
            const meta = document.createElement('p');
            meta.className = 'talk-meta';
            meta.textContent = [categories[story.category], story.date, story.place].filter(Boolean).join(' · ');
            const title = document.createElement('h3');
            title.textContent = story.title;
            body.append(meta, title);
            card.append(body);
            grid.prepend(card);
        }
    }

    async function loadPortfolioData() {
        if (runsOnWebsite) {
            try {
                const response = await fetch('./assets/data/portfolio.json');
                if (response.ok) {
                    const data = await response.json();
                    if (/^\d+\+?$/.test(String(data.peerReviews))) updateMetric('peerReviews', data.peerReviews);
                    if (Number.isInteger(data.patentDisclosures) && data.patentDisclosures >= 0) updateMetric('patentDisclosures', data.patentDisclosures);
                    if (Array.isArray(data.stories)) addLocalStories(data.stories);
                }
            } catch { /* The published content stays available. */ }
        }
        setupFilters();
    }

    const runsOnWebsite = !preview && /^https?:$/.test(location.protocol);
    const metricDate = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'America/Phoenix' });

    function normalizedTitle(value) {
        return value.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '');
    }

    function updatePaperCitations(works) {
        const byTitle = new Map(works
            .filter((work) => typeof work.title === 'string' && Number.isSafeInteger(work.citations) && work.citations >= 0)
            .map((work) => [normalizedTitle(work.title), work]));

        const matches = Array.from(document.querySelectorAll('#pubList .pub'), (paper) => {
            const title = paper.querySelector('.pub-title').textContent;
            const year = paper.querySelector('.pub-year').textContent.trim();
            const work = byTitle.get(normalizedTitle(title));
            const citation = paper.querySelector('.cite');
            const count = work && (!work.year || work.year === year) ? work.citations : null;
            return { citation, count };
        });

        const max = Math.max(1, ...matches.map(({ count }) => count ?? 0));
        for (const { citation, count } of matches) {
            citation.hidden = count === null;
            if (count === null) continue;
            citation.querySelector('.cite-n').textContent = 'Cited by ' + count;
            citation.querySelector('.cite-bar i').style.width = Math.round((count / max) * 100) + '%';
        }
    }

    async function loadScholar() {
        try {
            const response = await fetch('/api/scholar');
            if (!response.ok || response.status === 204) return;
            const data = await response.json();
            const date = new Date(data.updatedAt);
            if (![data.citations, data.hIndex, data.i10Index].every((value) => Number.isSafeInteger(value) && value >= 0) ||
                !Number.isFinite(date.getTime()) || !Array.isArray(data.works)) return;
            for (const key of ['citations', 'hIndex', 'i10Index']) updateMetric(key, data[key]);
            const label = metricDate.format(date);
            document.querySelectorAll('[data-scholar-date]').forEach((node) => {
                node.textContent = 'Google Scholar · retrieved ' + label;
            });
            document.querySelector('[data-scholar-table-date]').textContent = label;
            updateEvidence();
            updatePaperCitations(data.works);
            const listed = new Set(Array.from(document.querySelectorAll('.pub-title'), (item) => normalizedTitle(item.textContent)));
            const list = document.getElementById('scholar-items');
            for (const work of data.works) {
                const url = safeHttps(work.url, 'scholar.google.com');
                if (!url || !work.title || listed.has(normalizedTitle(work.title))) continue;
                const item = document.createElement('li');
                const anchor = document.createElement('a');
                anchor.href = url;
                anchor.textContent = work.title;
                anchor.target = '_blank';
                anchor.rel = 'noopener noreferrer';
                item.append(anchor);
                if (work.year) item.append(' · ' + work.year);
                list.append(item);
                listed.add(normalizedTitle(work.title));
            }
            document.getElementById('scholar-works').hidden = !list.children.length;
        } catch { /* The dated snapshot remains usable if the provider is unavailable. */ }
    }

    async function loadReviewMetrics() {
        try {
            const response = await fetch('/api/reviews');
            if (!response.ok || response.status === 204) return;
            const { reviewRecords, updatedAt } = await response.json();
            const date = new Date(updatedAt);
            if (!Number.isSafeInteger(reviewRecords) || reviewRecords < 0 || !Number.isFinite(date.getTime())) return;

            const label = metricDate.format(date);
            const headline = document.getElementById('review-headline');
            headline.removeAttribute('data-metric');
            headline.textContent = reviewRecords;
            document.getElementById('review-headline-label').textContent = 'Review records · Web of Science';
            const checked = document.getElementById('review-headline-date');
            checked.textContent = 'Web of Science · checked ' + label;
            checked.hidden = false;

            document.getElementById('wos-review-count').textContent = reviewRecords;
            const time = document.getElementById('wos-review-checked');
            time.dateTime = updatedAt;
            time.textContent = label;
            document.getElementById('wos-review-summary').hidden = false;
        } catch { /* The documented review record stays available. */ }
    }

    loadPortfolioData();
    if (runsOnWebsite) {
        loadScholar();
        loadReviewMetrics();
    }

    let closedDisclosures = [];
    window.addEventListener('beforeprint', () => {
        closedDisclosures = Array.from(document.querySelectorAll('details:not([open])'));
        closedDisclosures.forEach((item) => { item.open = true; });
    });
    window.addEventListener('afterprint', () => {
        closedDisclosures.forEach((item) => { item.open = false; });
        closedDisclosures = [];
    });

    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');
    const contactEmailLink = document.getElementById('contact-email').href;
    const emailInput = form.elements.email;
    const submit = form.querySelector('button[type="submit"]');
    const emailMode = preview || location.protocol === 'file:';
    if (emailMode) {
        document.getElementById('preview-contact-note').hidden = false;
        submit.textContent = 'Open email app';
    }
    form.addEventListener('input', (event) => {
        event.target.setCustomValidity?.('');
        event.target.removeAttribute('aria-invalid');
    });
    form.addEventListener('submit', async (event) => {
        event.preventDefault();
        const payload = Object.fromEntries(Array.from(new FormData(form), ([field, value]) => [field, value.trim()]));
        const emptyName = ['name', 'subject', 'message'].find((field) => !payload[field]);
        if (emptyName) {
            const input = form.elements[emptyName];
            input.setCustomValidity('Please enter a non-blank value.');
            input.setAttribute('aria-invalid', 'true');
            input.reportValidity();
            return;
        }

        if (emailMode) {
            const body = payload.message + '\n\n' + payload.name + '\n' + emailInput.value;
            status.textContent = 'Opening your email app with a draft.';
            location.href = contactEmailLink + '?subject=' + encodeURIComponent(payload.subject) + '&body=' + encodeURIComponent(body);
            return;
        }

        submit.disabled = true;
        const oldLabel = submit.textContent;
        submit.textContent = 'Sending…';
        status.className = 'form-status';
        status.textContent = '';
        try {
            const response = await fetch(form.action, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            if (!response.ok) throw new Error('Unable to send');
            form.reset();
            status.textContent = 'Thank you. Your message was sent.';
            status.classList.add('ok');
        } catch {
            status.textContent = 'Your message could not be sent. ';
            const alternative = document.createElement('a');
            alternative.href = contactEmailLink;
            alternative.textContent = 'Email Deep directly';
            status.append(alternative);
            status.classList.add('err');
        } finally {
            submit.disabled = false;
            submit.textContent = oldLabel;
        }
    });
})();
