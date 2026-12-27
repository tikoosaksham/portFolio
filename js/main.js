(function () {
  'use strict';

  const root = document.documentElement;
  const topbar = document.getElementById('topbar');
  const themeToggle = document.getElementById('theme-toggle');
  const menuBtn = document.getElementById('menu-btn');
  const sheet = document.getElementById('mobile-sheet');
  const snackbar = document.getElementById('snackbar');
  const dialog = document.getElementById('arch-dialog');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  // 1. Theme toggle (initial theme is applied inline in <head> to avoid a flash)
  const THEME_KEY = 'st-m3-theme';
  function syncThemeLabel() {
    if (!themeToggle) return;
    const dark = root.getAttribute('data-theme') === 'dark';
    themeToggle.setAttribute('aria-label', dark ? 'Switch to light theme' : 'Switch to dark theme');
  }
  syncThemeLabel();
  if (themeToggle) {
    themeToggle.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      root.setAttribute('data-theme', next);
      syncThemeLabel();
      try { localStorage.setItem(THEME_KEY, next); } catch (_) {}
    });
  }

  // 2. Ripple
  document.querySelectorAll('.interactive').forEach((el) => {
    el.addEventListener('pointerdown', (e) => {
      const rect = el.getBoundingClientRect();
      const size = Math.max(rect.width, rect.height);
      const ripple = document.createElement('span');
      ripple.className = 'ripple';
      ripple.style.width = ripple.style.height = size + 'px';
      ripple.style.left = e.clientX - rect.left - size / 2 + 'px';
      ripple.style.top = e.clientY - rect.top - size / 2 + 'px';
      el.appendChild(ripple);
      ripple.addEventListener('animationend', () => ripple.remove());
    });
  });

  // 3. Mobile menu
  if (menuBtn && sheet) {
    const close = () => { sheet.classList.remove('open'); menuBtn.setAttribute('aria-expanded', 'false'); };
    menuBtn.addEventListener('click', () => {
      const open = sheet.classList.toggle('open');
      menuBtn.setAttribute('aria-expanded', String(open));
    });
    sheet.querySelectorAll('a').forEach((a) => a.addEventListener('click', close));
    document.addEventListener('keydown', (e) => { if (e.key === 'Escape') close(); });
  }

  // 4. Filter chips
  const chips = document.querySelectorAll('.filter-chip');
  const sysCards = document.querySelectorAll('.sys-card');
  chips.forEach((chip) => {
    chip.addEventListener('click', () => {
      const filter = chip.getAttribute('data-filter');
      chips.forEach((c) => {
        const on = c === chip;
        c.classList.toggle('selected', on);
        c.setAttribute('aria-pressed', String(on));
      });
      sysCards.forEach((card) => {
        const cats = (card.getAttribute('data-category') || '').split(' ');
        card.classList.toggle('is-hidden', filter !== 'all' && !cats.includes(filter));
      });
    });
  });

  // 5. Deep-dive dialog
  const ARCH_DATA = {
    entitlement: {
      domain: 'Distributed systems · gRPC',
      title: 'Signal-driven gRPC entitlement engine',
      outcome: '6–10× median speedup · 4.5× p99 drop',
      challenge: 'Support eligibility reads fanned out synchronously across up to 8 downstream backends, causing high tail latency and exposing read-only callers to CRM contention even when CRM fields were discarded.',
      architecture: 'A signal-driven Java gRPC entitlement API with declarative signal-group read planning that prunes unnecessary upstream RPCs before execution. Six sequential database queries collapsed into one batched UNION ALL distributed SQL read with strict field projection and graceful partial-failure degradation.',
      impact: 'Validated at 2× peak staging load with zero errors and full parity via shadow dark-launching: 6–10× faster median latency (18–29 ms), 4.5× lower p99, and over 85% less downstream read fan-out.'
    },
    cache: {
      domain: 'Security · low-latency caching',
      title: 'Privacy-preserving priority customer cache',
      outcome: '~200 ns lock-free lookups · >10× less JVM heap',
      challenge: 'Support workflows needed sub-millisecond VIP customer tagging without adding storage RPCs to the serving path or keeping plaintext customer emails in databases or JVM heap dumps.',
      architecture: 'An in-process, lock-free lookup service that ingests daily sharded SSTable snapshots into a sorted primitive long[] of 64-bit ephemeral per-JVM HMAC-SHA256 digests (Google Tink), with streaming JSON shard parsing and bounded parallel loaders.',
      impact: '~200 ns lookups and over 10× lower retained heap, no GC scanning overhead and zero PII at rest. Hardened with six atomic-swap integrity checks: settle window, zero-byte rejection, contiguous shards, lookback fallback, monotonic dates and 14-day stale eviction.'
    },
    registry: {
      domain: 'Platform · declarative compilers',
      title: 'Declarative product registry & build-time SQL compiler',
      outcome: '>60% of onboarding via one config edit',
      challenge: 'Onboarding a new support product meant hand-editing duplicated metadata across 9+ Java services, batch pipelines and reconciliation SQL, where one missed file compiled cleanly and caused silent production drift.',
      architecture: 'A single-source-of-truth Protobuf registry loaded through a zero-cycle leaf Java index library with compile-time exhaustiveness checks, a fail-closed two-phase rollout contract, and a build-time compiler that emits golden-tested reconciliation SQL straight from the registry.',
      impact: 'Unified Cloud, Workspace, Chrome Enterprise and Maps product definitions. An audit of 12 months of launches showed over 60% of historical onboarding edits collapse into a single reviewed config change.'
    },
    spanner: {
      domain: 'Storage · batch pipelines',
      title: 'Zero-downtime Spanner migration & pipeline tuning',
      outcome: '>99% fewer timeouts · 9.1× faster p90 sync',
      challenge: 'A critical 37M-row customer mapping table sat on a deprecated cluster, while scheduled entitlement pipelines hit 40+ minute timeouts, OOM crashes and noisy churn pages.',
      architecture: 'Zero-downtime migration to sharded, geo-replicated Cloud Spanner using dual-writes with modification-threshold circuit breakers, distributed backfills, automated RTBF deletion and gRPC CRUD APIs. Pipelines re-tuned with broadcast hash joins, staggered cron windows and per-tier downgrade breakers.',
      impact: 'Zero-downtime 37M-row cutover, over 99% fewer 40+ minute timeouts, OOMs eliminated, 9.1× faster p90 sync, 50% less worker RAM, and paid-tier anomaly detection cut from days to hours.'
    },
    ai: {
      domain: 'AI systems · evals & agents',
      title: 'Production on-call triage agent & LLM factory',
      outcome: '−3,200 LoC boilerplate · automated drift evals',
      challenge: 'On-call teams needed trustworthy automated triage without prompt-injection risk or silent regressions, while internal agents carried thousands of lines of duplicated Python orchestration.',
      architecture: 'An autonomous triage assistant backed by a version-controlled knowledge base, one-hop specialist handoffs with fallback timers, locked-link validation against prompt injection, offline ablation suites and weekly drift alerts. Multi-agent tooling refactored into a declarative Protobuf LLM factory with cooldown gating and model-cost sweeps.',
      impact: 'Removed 3,200+ lines of duplicate boilerplate, measurably lifted triage accuracy over baseline, and shipped IDE sidecar and priority-tracking plugins that cut agent turns and token usage roughly in half.'
    },
    reliability: {
      domain: 'Reliability · full-stack tooling',
      title: 'Multi-tenant on-call portal & incident simulator',
      outcome: 'Adopted across multiple engineering rotations',
      challenge: 'On-call engineers cross-referenced half a dozen tools to correlate rollouts and flags with pages, and staging probes rarely exercised retry and timeout logic under real RPC failures.',
      architecture: 'A multi-tenant portal driven by a declarative rotation registry, a multi-replica-safe state store, hourly collectors, 2-way Google Docs handover sync, customer-ID masking and an embedded AI Q&A drawer, paired with an RPC fault-injection framework and a "Wheel of Misfortune" outage simulator.',
      impact: 'Adopted across multiple rotations. Live drills with realistic trace waterfalls and canary rollback controls surfaced runbook gaps before real outages did.'
    }
  };

  if (dialog) {
    const $ = (id) => document.getElementById(id);
    document.querySelectorAll('[data-open-arch]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const item = ARCH_DATA[btn.getAttribute('data-open-arch')];
        if (!item) return;
        $('dialog-domain').textContent = item.domain;
        $('dialog-title').textContent = item.title;
        $('dialog-outcome').textContent = item.outcome;
        $('dialog-challenge').textContent = item.challenge;
        $('dialog-arch').textContent = item.architecture;
        $('dialog-impact').textContent = item.impact;
        dialog.showModal();
      });
    });
    dialog.querySelectorAll('[data-close-dialog]').forEach((b) => b.addEventListener('click', () => dialog.close()));
    dialog.addEventListener('click', (e) => { if (e.target === dialog) dialog.close(); });
  }

  // 6. Snackbar + copy email
  let snackTimer = null;
  function showSnackbar(msg) {
    if (!snackbar) return;
    snackbar.textContent = msg;
    snackbar.classList.add('show');
    clearTimeout(snackTimer);
    snackTimer = setTimeout(() => snackbar.classList.remove('show'), 2600);
  }
  window.__showSnackbar = showSnackbar;

  document.querySelectorAll('[data-copy-email]').forEach((btn) => {
    btn.addEventListener('click', async () => {
      const email = btn.getAttribute('data-copy-email');
      try {
        await navigator.clipboard.writeText(email);
      } catch (_) {
        const t = document.createElement('textarea');
        t.value = email; t.style.position = 'fixed'; t.style.opacity = '0';
        document.body.appendChild(t); t.select();
        try { document.execCommand('copy'); } catch (__) {}
        t.remove();
      }
      showSnackbar('Copied ' + email);
    });
  });

  const printBtn = document.getElementById('print-page-btn');
  if (printBtn) printBtn.addEventListener('click', () => window.print());

  // 7. Count-up numbers
  function countUp(el) {
    const target = parseFloat(el.getAttribute('data-count'));
    const comma = el.getAttribute('data-format') === 'comma';
    const fmt = (v) => (comma ? Math.round(v).toLocaleString('en-US') : String(Math.round(v)));
    if (reduceMotion) { el.textContent = fmt(target); return; }
    const dur = 1400;
    const start = performance.now();
    function frame(now) {
      const t = Math.min(1, (now - start) / dur);
      const eased = 1 - Math.pow(1 - t, 4);
      el.textContent = fmt(target * eased);
      if (t < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  // 8. Scroll reveal
  const revealEls = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add('in');
        entry.target.querySelectorAll('[data-count]').forEach(countUp);
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });
    revealEls.forEach((el) => io.observe(el));
  } else {
    revealEls.forEach((el) => el.classList.add('in'));
  }

  // 9. Avatar parallax
  const stage = document.getElementById('avatar-stage');
  const hero = document.querySelector('.hero');
  if (stage && hero && !reduceMotion && window.matchMedia('(pointer: fine)').matches) {
    const layers = stage.querySelectorAll('[data-depth]');
    let raf = 0;
    hero.addEventListener('pointermove', (e) => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const r = stage.getBoundingClientRect();
        const dx = (e.clientX - (r.left + r.width / 2)) / window.innerWidth;
        const dy = (e.clientY - (r.top + r.height / 2)) / window.innerHeight;
        layers.forEach((l) => {
          const d = parseFloat(l.getAttribute('data-depth')) || 0;
          l.style.transform = 'translate3d(' + (dx * d).toFixed(2) + 'px,' + (dy * d).toFixed(2) + 'px,0)';
        });
      });
    });
    hero.addEventListener('pointerleave', () => layers.forEach((l) => (l.style.transform = '')));
  }

  // 10. Scroll progress, top bar elevation, scroll spy, timeline fill
  const progress = document.getElementById('scroll-progress-bar');
  const navLinks = Array.from(document.querySelectorAll('.nav a[href^="#"]'));
  const sections = navLinks.map((a) => document.querySelector(a.getAttribute('href'))).filter(Boolean);
  const timeline = document.getElementById('timeline');
  const tlFill = document.getElementById('timeline-fill');
  let ticking = false;

  function onScroll() {
    ticking = false;
    const y = window.scrollY;
    const max = document.documentElement.scrollHeight - window.innerHeight;
    if (progress) progress.style.width = (max > 0 ? (y / max) * 100 : 0) + '%';
    if (topbar) topbar.classList.toggle('scrolled', y > 12);

    let active = '';
    for (const sec of sections) if (sec.offsetTop <= y + 160) active = sec.id;
    navLinks.forEach((a) => a.classList.toggle('active', a.getAttribute('href') === '#' + active));

    if (timeline && tlFill) {
      const r = timeline.getBoundingClientRect();
      const p = (window.innerHeight * 0.6 - r.top) / r.height;
      tlFill.style.height = Math.max(0, Math.min(1, p)) * 100 + '%';
    }
  }
  window.addEventListener('scroll', () => {
    if (!ticking) { ticking = true; requestAnimationFrame(onScroll); }
  }, { passive: true });
  window.addEventListener('resize', onScroll);
  onScroll();
})();
