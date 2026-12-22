/**
 * Deep Pujara — Portfolio interactions
 */
(function () {
    'use strict';

    const root = document.documentElement;
    const header = document.getElementById('siteHeader');
    const menu = document.getElementById('navMenu');
    const menuToggle = document.getElementById('menuToggle');

    // ------------------------------------------------------------
    // Design direction previews
    // ------------------------------------------------------------
    const designButtons = Array.from(document.querySelectorAll('[data-design-choice]'));
    function setDesign(name) {
        const valid = designButtons.some(function (button) { return button.dataset.designChoice === name; });
        const choice = valid ? name : 'fieldnotes';
        root.dataset.design = choice;
        designButtons.forEach(function (button) {
            button.setAttribute('aria-pressed', String(button.dataset.designChoice === choice));
        });
    }
    let savedDesign = 'fieldnotes';
    try { savedDesign = localStorage.getItem('portfolio-design-v2') || savedDesign; } catch (e) { /* storage unavailable */ }
    setDesign(savedDesign);
    designButtons.forEach(function (button) {
        button.addEventListener('click', function () {
            setDesign(button.dataset.designChoice);
            try { localStorage.setItem('portfolio-design-v2', button.dataset.designChoice); } catch (e) { /* storage unavailable */ }
        });
    });

    // ------------------------------------------------------------
    // Mobile / tablet menu
    // ------------------------------------------------------------
    function setMenu(open) {
        menu.classList.toggle('open', open);
        menuToggle.setAttribute('aria-expanded', String(open));
        menuToggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
    }

    menuToggle.addEventListener('click', function (e) {
        e.stopPropagation();
        setMenu(!menu.classList.contains('open'));
    });
    menu.querySelectorAll('a').forEach(function (a) {
        a.addEventListener('click', function () { setMenu(false); });
    });
    document.addEventListener('click', function (e) {
        if (menu.classList.contains('open') && !menu.contains(e.target)) setMenu(false);
    });
    document.addEventListener('keydown', function (e) {
        if (e.key === 'Escape' && menu.classList.contains('open')) {
            setMenu(false);
            menuToggle.focus();
        }
    });

    // ------------------------------------------------------------
    // Theme toggle (remembers choice; defaults to system setting)
    // ------------------------------------------------------------
    document.getElementById('themeToggle').addEventListener('click', function () {
        const current = root.getAttribute('data-theme') ||
            (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
        const next = current === 'dark' ? 'light' : 'dark';
        root.setAttribute('data-theme', next);
        try { localStorage.setItem('theme', next); } catch (e) { /* storage unavailable */ }
    });

    // ------------------------------------------------------------
    // Header border on scroll
    // ------------------------------------------------------------
    function onScroll() {
        header.classList.toggle('scrolled', window.scrollY > 8);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    // ------------------------------------------------------------
    // Active nav link for the section in view
    // ------------------------------------------------------------
    const navLinks = Array.from(document.querySelectorAll('.nav-link'));
    const sections = navLinks
        .map(function (l) { return document.querySelector(l.getAttribute('href')); })
        .filter(Boolean);

    if ('IntersectionObserver' in window) {
        const spy = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                navLinks.forEach(function (l) {
                    l.classList.toggle('active', l.getAttribute('href') === '#' + entry.target.id);
                });
            });
        }, { rootMargin: '-45% 0px -50% 0px' });
        sections.forEach(function (s) { spy.observe(s); });

        // Gentle reveal on scroll
        const reveal = new IntersectionObserver(function (entries, obs) {
            entries.forEach(function (entry) {
                if (entry.isIntersecting) {
                    entry.target.classList.add('in');
                    obs.unobserve(entry.target);
                }
            });
        }, { rootMargin: '0px 0px -40px 0px', threshold: 0.05 });
        document.querySelectorAll('.reveal').forEach(function (el) { reveal.observe(el); });
    } else {
        document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    }

    // ------------------------------------------------------------
    // Filters (publications, talks): each group targets a list whose
    // children carry space-separated data-tags
    // ------------------------------------------------------------
    document.querySelectorAll('.filter-group[data-target]').forEach(function (group) {
        const list = document.getElementById(group.dataset.target);
        if (!list) return;
        const items = list.querySelectorAll('[data-tags]');
        const buttons = group.querySelectorAll('.filter-btn');
        buttons.forEach(function (btn) {
            btn.addEventListener('click', function () {
                const f = btn.dataset.filter;
                buttons.forEach(function (b) { b.setAttribute('aria-pressed', String(b === btn)); });
                items.forEach(function (item) {
                    item.hidden = f !== 'all' && item.dataset.tags.split(' ').indexOf(f) === -1;
                });
            });
        });
    });

    // ------------------------------------------------------------
    // Printing: show everything (collapsed roles, filtered items, reveals)
    // ------------------------------------------------------------
    window.addEventListener('beforeprint', function () {
        document.querySelectorAll('details').forEach(function (d) { d.open = true; });
        document.querySelectorAll('.reveal').forEach(function (el) { el.classList.add('in'); });
    });

    // ------------------------------------------------------------
    // Contact form
    // ------------------------------------------------------------
    const form = document.getElementById('contactForm');
    const status = document.getElementById('formStatus');

    if (form) {
        form.addEventListener('submit', async function (e) {
            e.preventDefault();
            status.className = 'form-status';

            if (!form.checkValidity()) {
                status.textContent = 'Please fill in every field with a valid email address.';
                status.classList.add('err');
                const firstInvalid = form.querySelector(':invalid');
                if (firstInvalid) firstInvalid.focus();
                return;
            }

            const btn = form.querySelector('button[type="submit"]');
            const label = btn.textContent;
            btn.disabled = true;
            btn.textContent = 'Sending…';
            status.textContent = '';

            try {
                const res = await fetch('/api/contact', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({
                        name: form.name.value.trim(),
                        email: form.email.value.trim(),
                        subject: form.subject.value.trim(),
                        message: form.message.value.trim()
                    })
                });
                if (!res.ok) throw new Error('Server responded ' + res.status);
                form.reset();
                status.textContent = 'Thank you — your message was sent. I will reply soon.';
                status.classList.add('ok');
            } catch (err) {
                console.error('Contact form error:', err);
                status.innerHTML = 'Sorry, the message could not be sent. Please email <a href="mailto:deeppujara27@gmail.com">deeppujara27@gmail.com</a>.';
                status.classList.add('err');
            } finally {
                btn.disabled = false;
                btn.textContent = label;
            }
        });
    }
})();
