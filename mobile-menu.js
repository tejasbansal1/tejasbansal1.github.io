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
  const formats = Array.from(filters.querySelectorAll('button'));
  function showFormat(selected) {
    formats.forEach(button => {
      const visible = button === selected;
      document.getElementById(button.getAttribute('aria-controls')).hidden = !visible;
      button.setAttribute('aria-selected', String(visible));
      button.tabIndex = visible ? 0 : -1;
    });
  }
  formats.forEach(button => button.addEventListener('click', () => {
    showFormat(button);
    history.replaceState(history.state, '', '#' + button.getAttribute('aria-controls'));
  }));
  filters.addEventListener('keydown', event => {
    const index = formats.indexOf(event.target);
    if (index < 0) return;
    let next;
    switch (event.key) {
      case 'ArrowRight': next = (index + 1) % formats.length; break;
      case 'ArrowLeft': next = (index + formats.length - 1) % formats.length; break;
      case 'Home': next = 0; break;
      case 'End': next = formats.length - 1; break;
      default: return;
    }
    event.preventDefault();
    formats[next].focus();
    formats[next].click();
  });
  function linkedFormat() {
    if (location.hash === '#research') return formats[0];
    return formats.find(button => '#' + button.getAttribute('aria-controls') === location.hash);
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

// Keep the library's PDF links usable without JavaScript or dialog support.
const sample = document.getElementById('sample');
if (sample?.showModal) {
  const pages = {
    desk: [['Business model', 4], ['Key drivers', 10], ['Financials', 11]],
    leela: [['Business model', 4], ['Room rates', 10], ['Financials', 11]],
    peb: [['Industry', 4], ['Peers', 6], ['Financials', 12]]
  };
  const gallery = sample.querySelector('.report-grid');
  const reader = sample.querySelector('.sample-layout');
  const title = sample.querySelector('h2');
  const category = sample.querySelector('.eyebrow');
  const mode = sample.querySelector('.sample-mode');
  const back = sample.querySelector('.sample-back');
  const sections = sample.querySelector('.sample-pages');
  const sheet = sample.querySelector('.sheet-view');
  const zoom = sheet.querySelector('button');
  const image = sheet.querySelector('img');
  const caption = sample.querySelector('figcaption');
  let selectedCard;

  function showGallery() {
    title.textContent = 'Sample reports';
    category.textContent = 'Inside RA Desk';
    reader.hidden = true;
    gallery.hidden = mode.hidden = false;
    sample.scrollTop = 0;
  }

  function setZoom(enlarged) {
    sheet.classList.toggle('enlarged', enlarged);
    const instruction = enlarged ? 'Zoom out' : 'Zoom in';
    zoom.setAttribute('aria-label', instruction + ' · ' + image.alt);
    const page = sections.querySelector('[aria-pressed="true"]').dataset.page;
    caption.textContent = 'Page ' + page + ' · Select page to ' + instruction.toLowerCase();
    sheet.scrollTo(0, 0);
  }

  function readReport(card) {
    const key = card.dataset.report;
    selectedCard = card;
    gallery.hidden = mode.hidden = true;
    reader.dataset.report = key;
    reader.hidden = false;
    title.textContent = card.querySelector('h3').textContent;
    category.textContent = card.querySelector('small span').textContent;
    reader.querySelector('a').href = card.querySelector('a').href;
    sections.replaceChildren();
    for (const [label, page] of pages[key]) {
      const button = document.createElement('button');
      button.type = 'button';
      button.dataset.page = page;
      const number = document.createElement('span');
      number.textContent = 'p. ' + page;
      button.append(label, number);
      button.addEventListener('click', () => {
        for (const option of sections.children) option.setAttribute('aria-pressed', String(option === button));
        image.alt = title.textContent + ' - ' + label;
        image.src = 'images/' + key + '-' + page + '.webp';
        setZoom(false);
      });
      sections.append(button);
    }
    sections.firstElementChild.click();
    back.focus();
    sample.scrollTop = 0;
  }

  for (const card of gallery.children) {
    card.querySelector('button').addEventListener('click', () => readReport(card));
  }
  mode.addEventListener('click', () => {
    mode.textContent = gallery.classList.toggle('list') ? 'Grid view' : 'List view';
  });
  back.addEventListener('click', () => {
    showGallery();
    selectedCard.querySelector('button').focus();
  });
  image.addEventListener('error', () => {
    caption.textContent = 'Preview unavailable. Open the full report to read this page.';
  });
  zoom.addEventListener('click', event => {
    const enlarge = !sheet.classList.contains('enlarged');
    const bounds = image.getBoundingClientRect();
    setZoom(enlarge);
    if (enlarge && event.detail && bounds.width && bounds.height) {
      const x = (event.clientX - bounds.left) / bounds.width;
      const y = (event.clientY - bounds.top) / bounds.height;
      sheet.scrollTo(x * image.width - sheet.clientWidth / 2, y * image.height - sheet.clientHeight / 2);
    }
  });

  sample.querySelector('.sample-close').addEventListener('click', () => sample.close());
  sample.addEventListener('click', event => {
    if (event.target.closest('.sample-footer a')) sample.close();
    if (event.target !== sample) return;
    const rect = sample.getBoundingClientRect();
    if (event.clientX < rect.left || event.clientX > rect.right ||
        event.clientY < rect.top || event.clientY > rect.bottom) sample.close();
  });
  document.querySelectorAll('[data-preview]').forEach(link => {
    link.setAttribute('aria-haspopup', 'dialog');
    link.addEventListener('click', event => {
      if (event.ctrlKey || event.shiftKey || event.metaKey || event.altKey) return;
      event.preventDefault();
      showGallery();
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
