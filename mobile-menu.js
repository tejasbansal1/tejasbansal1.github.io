const toggle = document.getElementById('menu-toggle');
const navigation = document.getElementById('navigation');

function setMenu(open) {
  toggle.setAttribute('aria-expanded', String(open));
}

toggle.addEventListener('click', () => setMenu(toggle.getAttribute('aria-expanded') !== 'true'));
document.addEventListener('click', event => {
  if (!toggle.contains(event.target)) setMenu(false);
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') {
    setMenu(false);
    toggle.focus();
  }
});
document.addEventListener('focusin', event => {
  if (!event.target.closest('.nav-bar')) setMenu(false);
});
window.matchMedia('(min-width: 961px)').addEventListener('change', () => setMenu(false));

if (document.body.classList.contains('home')) {
  const sections = Array.from(navigation.querySelectorAll('a'), link => ({
    link, target: document.querySelector(link.hash)
  }));
  let current;
  function highlightSection() {
    const threshold = window.innerHeight * 0.32;
    const active = sections.findLast(section => section.target.getBoundingClientRect().top <= threshold) || sections[0];
    if (active === current) return;
    current?.link.removeAttribute('aria-current');
    active.link.setAttribute('aria-current', 'location');
    current = active;
  }
  highlightSection();
  window.addEventListener('scroll', highlightSection, { passive: true });
  window.addEventListener('resize', highlightSection);

  const filters = document.querySelector('.filters');
  const formats = filters.querySelectorAll('button');
  function showFormat(selected) {
    formats.forEach(button => {
      const visible = button === selected;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !visible;
      button.setAttribute('aria-pressed', String(visible));
    });
  }
  formats.forEach(button => button.addEventListener('click', () => showFormat(button)));
  function linkedFormat() {
    return Array.from(formats).find(button => '#' + button.getAttribute('aria-controls') === location.hash);
  }
  showFormat(linkedFormat() || formats[0]);
  window.addEventListener('hashchange', () => {
    const format = linkedFormat();
    if (format) {
      showFormat(format);
      document.getElementById('research').scrollIntoView();
    }
  });
  filters.hidden = false;

  const morePosts = document.getElementById('more-posts');
  const postToggle = document.querySelector('[aria-controls="more-posts"]');
  morePosts.hidden = true;
  postToggle.hidden = false;
  postToggle.addEventListener('click', () => {
    morePosts.hidden = !morePosts.hidden;
    postToggle.setAttribute('aria-expanded', String(!morePosts.hidden));
    postToggle.textContent = morePosts.hidden ? 'Show more posts' : 'Show fewer posts';
    if (morePosts.hidden) {
      document.getElementById('research').scrollIntoView();
      filters.querySelector('[aria-controls="posts"]').focus({ preventScroll: true });
    } else {
      morePosts.querySelector('a').focus({ preventScroll: true });
    }
  });

  const quotes = document.querySelector('#client-quotes');
  const slides = quotes.querySelectorAll('figure');
  const controls = document.querySelector('.quote-controls');
  const [previous, next] = controls.querySelectorAll('button');
  let selected = 0;

  function showQuote(index) {
    selected = (index + slides.length) % slides.length;
    slides.forEach((slide, i) => slide.setAttribute('aria-hidden', String(i !== selected)));
    controls.querySelector('.quote-count').textContent = (selected + 1) + ' / ' + slides.length;
  }

  previous.addEventListener('click', () => showQuote(selected - 1));
  next.addEventListener('click', () => showQuote(selected + 1));
  controls.addEventListener('keydown', event => {
    if (event.key === 'ArrowLeft') showQuote(selected - 1);
    if (event.key === 'ArrowRight') showQuote(selected + 1);
  });
  let swipeStart;
  quotes.addEventListener('pointerdown', event => {
    if (event.isPrimary && event.pointerType === 'touch') swipeStart = event.clientX;
  });
  quotes.addEventListener('pointerup', event => {
    if (!event.isPrimary || event.pointerType !== 'touch') return;
    const distance = event.clientX - swipeStart;
    if (Math.abs(distance) > 50) showQuote(selected + (distance < 0 ? 1 : -1));
  });
  showQuote(0);
  controls.hidden = false;
}

// Leave the YouTube links usable when a browser cannot open a dialog.
const player = document.getElementById('player');
if (player?.showModal) {
  const watch = player.querySelector('a');
  const title = player.querySelector('h3');
  player.querySelector('button').addEventListener('click', () => player.close());
  player.addEventListener('close', () => player.querySelector('iframe')?.remove());
  document.querySelectorAll('#videos .video').forEach(link => {
    const thumbnail = link.querySelector('img');
    function fallbackThumbnail() {
      if (thumbnail.src.endsWith('maxresdefault.jpg')) {
        thumbnail.src = thumbnail.src.replace('maxresdefault.jpg', 'hqdefault.jpg');
      } else {
        thumbnail.hidden = true;
      }
    }
    thumbnail.addEventListener('error', fallbackThumbnail);
    if (thumbnail.complete && !thumbnail.naturalWidth) fallbackThumbnail();
    link.setAttribute('aria-haspopup', 'dialog');
    link.querySelector('.visually-hidden')?.remove();
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      const id = new URL(link.href).searchParams.get('v');
      const frame = document.createElement('iframe');
      title.textContent = link.querySelector('.video-name').textContent;
      watch.href = link.href;
      frame.title = title.textContent;
      frame.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&playsinline=1&rel=0';
      frame.allow = 'autoplay; encrypted-media; picture-in-picture';
      frame.allowFullscreen = true;
      watch.before(frame);
      player.showModal();
    });
  });
}

// Keep third-party portfolio data out of the pricing grid and load it on demand.
const portfolio = document.getElementById('portfolio');
if (portfolio?.showModal) {
  const title = portfolio.querySelector('h3');
  const note = portfolio.querySelector('.performance-note');
  const host = portfolio.querySelector('.portfolio-frame');
  const external = portfolio.querySelector('a');
  const compact = window.matchMedia('(max-width: 639px)');
  let scriptReady;

  function loadSmallcase() {
    if (!scriptReady) {
      scriptReady = new Promise((resolve, reject) => {
        const script = document.createElement('script');
        script.src = 'https://www.smallcase.com/embed/assets/embed.js';
        script.onload = resolve;
        script.onerror = () => {
          scriptReady = null;
          script.remove();
          reject(new Error('Could not load smallcase'));
        };
        document.head.append(script);
      });
    }
    return scriptReady;
  }

  async function renderPortfolio() {
    const embed = document.createElement('div');
    host.replaceChildren(embed);
    note.textContent = 'Loading portfolio details…';
    try {
      await loadSmallcase();
      if (!embed.isConnected) return;
      embed.className = 'sc-embed';
      Object.assign(embed.dataset, {
        smallcase: 'true',
        scid: new URL(external.href).pathname.split('/').pop(),
        cardsize: compact.matches ? 'small' : 'big',
        cta: 'view',
        viewoncreatorplatform: 'true',
        source: 'equityinsightselite.com',
        campaign: 'website-pricing'
      });
      window.scEmbedController.load();
      const frame = embed.querySelector('iframe');
      frame.title = title.textContent + ' – smallcase details and performance chart';
      note.textContent = 'Select “See Performance” to review the disclosures and view the chart.';
    } catch {
      if (!embed.isConnected) return;
      host.replaceChildren();
      note.textContent = 'The chart couldn’t load here. Open smallcase below to view the portfolio.';
    }
  }

  document.querySelectorAll('.portfolio-view').forEach(button => {
    button.hidden = false;
    button.addEventListener('click', () => {
      const card = button.closest('article');
      title.textContent = card.querySelector('h3').textContent;
      external.href = card.querySelector('a').href;
      portfolio.showModal();
      renderPortfolio();
    });
  });
  compact.addEventListener('change', () => {
    if (portfolio.open) renderPortfolio();
  });
  portfolio.querySelector('button').addEventListener('click', () => portfolio.close());
  portfolio.addEventListener('close', () => host.replaceChildren());
}

// Keep the original PDF links usable without dialog support or JavaScript.
const sample = document.getElementById('sample');
if (sample?.showModal) {
  const sections = sample.querySelectorAll('[data-page]');
  const sheet = sample.querySelector('.sheet-view');
  const zoom = sheet.querySelector('button');
  const image = sheet.querySelector('img');
  const caption = sample.querySelector('figcaption');
  const descriptions = {
    4: 'Patient journey and the hospital cluster model',
    10: 'Bed capacity, occupancy and revenue per occupied bed',
    11: 'Quarterly results, revenue and margins'
  };

  function setZoom(enlarged) {
    sheet.classList.toggle('enlarged', enlarged);
    const instruction = enlarged ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-label', instruction + ' · ' + image.alt);
    const page = sample.querySelector('[aria-pressed="true"]').dataset.page;
    caption.textContent = 'Page ' + page + ' of 14 · Select page to ' + instruction.toLowerCase();
    sheet.scrollTo(0, 0);
  }

  function chooseSection(selected) {
    const page = selected.dataset.page;
    sections.forEach(button => button.setAttribute('aria-pressed', String(button === selected)));
    image.alt = descriptions[page];
    setZoom(false);
    image.src = 'images/desk-' + page + '.webp';
  }

  image.addEventListener('error', () => {
    caption.textContent = 'Preview unavailable. Open the full report below.';
  });
  zoom.addEventListener('click', event => {
    const enlarge = !sheet.classList.contains('enlarged');
    const bounds = image.getBoundingClientRect();
    setZoom(enlarge);
    if (enlarge && event.detail) {
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      sheet.scrollTo(x * image.width - sheet.clientWidth / 2, y * image.height - sheet.clientHeight / 2);
    }
  });
  sections.forEach(button => button.addEventListener('click', () => chooseSection(button)));
  sample.querySelector('.sample-close').addEventListener('click', () => sample.close());
  document.querySelectorAll('[data-preview]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.querySelector('.visually-hidden')?.remove();
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      chooseSection(sections[0]);
      sample.showModal();
      sample.scrollTop = 0;
    });
  });
}

// Track intent at each handoff. Only the payment provider can confirm a purchase.
document.addEventListener('click', event => {
  const link = event.target.closest('a');
  if (!link || typeof window.gtag !== 'function') return;
  const path = link.getAttribute('href');
  let action;
  if (link.hasAttribute('data-preview') && event.defaultPrevented) action = 'report_preview';
  else if (path?.endsWith('sample-research-report-yatharth-q2fy27.pdf')) action = 'sample_pdf_click';
  else if (link.hash === '#subscribe') action = 'annual_plan_click';
  else if (path === 'onboarding.html') action = 'subscription_start';
  else if (link.hostname === 'sign.zoho.in') action = 'esign_click';
  else if (link.hostname === 'wa.me') action = 'whatsapp_click';
  if (action) {
    const source = link.dataset.source || link.closest('section')?.id || (link.closest('header') ? 'header' : 'footer');
    window.gtag('event', action, { link_placement: source });
  }
});
