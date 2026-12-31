// Demo wallet only: no API calls, nothing is stored.
(() => {
  const $ = (id) => document.getElementById(id);
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const hasFinePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  const TAG = 'kr-4821930576';
  const dots = [...document.querySelectorAll('.pin i')];
  const buttons = [...document.querySelectorAll('.actions button')];
  const naira = (n) => '₦' + n.toLocaleString('en-NG', { minimumFractionDigits: 2 });
  const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  let balance = 5000;

  // Scroll progress & sticky header state
  const topShell = $('topShell');
  const progress = $('scrollProgress');
  window.addEventListener('scroll', () => {
    const y = window.scrollY;
    const max = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
    if (progress) progress.style.width = `${(y / max) * 100}%`;
    if (topShell) topShell.classList.toggle('scrolled', y > 24);
  }, { passive: true });

  // Mobile menu drawer
  const menuToggle = $('menuToggle');
  const drawer = $('mobileDrawer');
  const setDrawer = (open) => {
    drawer.classList.toggle('open', open);
    drawer.setAttribute('aria-hidden', String(!open));
    menuToggle.setAttribute('aria-expanded', String(open));
    document.body.style.overflow = open ? 'hidden' : '';
  };
  menuToggle?.addEventListener('click', () => setDrawer(!drawer.classList.contains('open')));
  drawer?.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setDrawer(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer?.classList.contains('open')) setDrawer(false);
  });

  // Subtle 3D wallet tilt on desktop hover
  const walletCard = $('walletCard');
  const stage = document.querySelector('.device-stage');
  if (hasFinePointer && !prefersReducedMotion && walletCard && stage) {
    stage.addEventListener('mousemove', (e) => {
      const r = stage.getBoundingClientRect();
      const x = ((e.clientX - r.left) / r.width - 0.5) * 10;
      const y = ((e.clientY - r.top) / r.height - 0.5) * -8;
      walletCard.style.transform = `rotateY(${x}deg) rotateX(${y}deg)`;
    });
    stage.addEventListener('mouseleave', () => {
      walletCard.style.transform = '';
    });
  }

  // Animated balance counter
  function animateBalance(from, to) {
    const el = $('balance');
    if (prefersReducedMotion) {
      el.textContent = naira(to);
      return;
    }
    const start = performance.now();
    const duration = 380;
    const tick = (now) => {
      const t = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      el.textContent = naira(from + (to - from) * eased);
      if (t < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  function record(label, amount, colour, icon, bgClass) {
    const li = document.createElement('li');
    const nameWrap = document.createElement('span');
    nameWrap.className = 'tx-name';
    const ico = document.createElement('i');
    ico.className = `tx-ico ${bgClass}`;
    ico.textContent = icon;
    const text = document.createTextNode(label);
    nameWrap.append(ico, text);

    const value = document.createElement('b');
    value.textContent = amount;
    value.className = colour;

    li.append(nameWrap, value);
    $('activity').prepend(li);
    while ($('activity').children.length > 3) $('activity').lastElementChild.remove();
  }

  // Copy tag helper
  async function copyTag(feedbackEl, defaultText) {
    try {
      await navigator.clipboard.writeText(TAG);
      if (feedbackEl) feedbackEl.textContent = 'Copied';
      $('status').textContent = `Copied tag: ${TAG}`;
    } catch {
      $('status').textContent = `Share your tag: ${TAG}`;
    }
    if (feedbackEl) {
      setTimeout(() => { feedbackEl.textContent = defaultText; }, 1400);
    }
  }

  $('heroCopyTag')?.addEventListener('click', () => copyTag($('heroCopyLabel'), 'Copy'));
  $('cardCopyTag')?.addEventListener('click', () => copyTag(null, ''));

  // Send ₦500 with PIN animation
  $('send')?.addEventListener('click', async () => {
    $('qrDrawer').hidden = true;
    $('pinPanel').hidden = false;

    if (balance < 500) {
      $('status').textContent = 'Insufficient balance. Top up first.';
      return;
    }
    buttons.forEach((b) => (b.disabled = true));
    $('status').textContent = 'Entering PIN…';
    for (const dot of dots) {
      await wait(140);
      dot.classList.add('on');
    }
    await wait(220);
    const prev = balance;
    balance -= 500;
    animateBalance(prev, balance);
    record('To: Tunde', '-' + naira(500), 'blue', '↑', 'blue-bg');
    $('status').textContent = 'Sent ₦500.00 to Tunde';
    dots.forEach((d) => d.classList.remove('on'));
    buttons.forEach((b) => (b.disabled = false));
  });

  // Top up ₦1,000
  $('topup')?.addEventListener('click', () => {
    $('qrDrawer').hidden = true;
    $('pinPanel').hidden = false;
    const prev = balance;
    balance += 1000;
    animateBalance(prev, balance);
    record('Top Up', '+' + naira(1000), 'amber', '+', 'amber-bg');
    $('status').textContent = 'Added ₦1,000.00 of test funds';
  });

  // Receive QR drawer
  $('receive')?.addEventListener('click', () => {
    $('pinPanel').hidden = true;
    $('qrDrawer').hidden = false;
  });
  $('closeQr')?.addEventListener('click', () => {
    $('qrDrawer').hidden = true;
    $('pinPanel').hidden = false;
    $('status').textContent = `Share your tag: ${TAG}`;
  });

  // Offline handshake interactive steps
  const hsSteps = [...document.querySelectorAll('.hs-step')];
  const hsDetail = $('hsDetail');
  hsSteps.forEach((step) => {
    step.addEventListener('click', () => {
      hsSteps.forEach((s) => s.classList.remove('active'));
      step.classList.add('active');
      if (hsDetail) hsDetail.textContent = step.dataset.detail;
    });
  });

  // Scroll reveal
  const reveals = document.querySelectorAll('.reveal');
  if (!prefersReducedMotion && 'IntersectionObserver' in window) {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12 });
    reveals.forEach((el) => observer.observe(el));
  } else {
    reveals.forEach((el) => el.classList.add('visible'));
  }
})();


// Download counter and feedback box (needs site_routes.py on the backend)
(() => {
  const API = 'https://kerion.onrender.com/api/site';
  const $ = (id) => document.getElementById(id);

  async function api(path, options) {
    const res = await fetch(API + path, options);
    const json = await res.json();
    if (!json.success) throw new Error(json.error);
    return json.data;
  }

  const showCount = (data) => { $('dlCount').textContent = data.count.toLocaleString(); };
  api('/downloads').then(showCount).catch(() => {});

  // Counts button clicks, not finished installs
  $('apkLink').addEventListener('click', () => {
    api('/downloads', { method: 'POST', keepalive: true }).then(showCount).catch(() => {});
  });

  $('feedbackForm').addEventListener('submit', async (e) => {
    e.preventDefault();
    const button = e.target.querySelector('button');
    const status = $('feedbackStatus');
    button.disabled = true;
    status.textContent = 'Sending…';
    try {
      await api('/feedback', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: $('message').value.trim(),
          rating: Number($('rating').value) || null,
        }),
      });
      e.target.reset();
      status.textContent = 'Thanks, we got it.';
    } catch (err) {
      status.textContent = err instanceof TypeError ? 'Could not reach the server. Try again.' : err.message;
    } finally {
      button.disabled = false;
    }
  });
})();
