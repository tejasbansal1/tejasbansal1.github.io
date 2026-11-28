// Mobile menu toggle

document.addEventListener('DOMContentLoaded', function() {
  const menuToggle = document.getElementById('menu-toggle');
  const mobileMenu = document.getElementById('mobile-menu');

  if (!menuToggle || !mobileMenu) return;

  function closeMobileMenu() {
    mobileMenu.classList.add('hidden');
    menuToggle.setAttribute('aria-expanded', 'false');
  }

  function focusHashTarget(hash) {
    const target = hash ? document.querySelector(hash) : null;
    if (target) {
      if (!target.hasAttribute('tabindex')) target.setAttribute('tabindex', '-1');
      target.focus({ preventScroll: true });
    } else {
      menuToggle.focus();
    }
  }

  menuToggle.addEventListener('click', function(event) {
    event.stopPropagation(); // Prevent click from bubbling to document
    mobileMenu.classList.toggle('hidden');
    const isExpanded = !mobileMenu.classList.contains('hidden');
    menuToggle.setAttribute('aria-expanded', isExpanded.toString());
  });

  // Auto-close mobile menu on link click
  const mobileMenuLinks = mobileMenu.querySelectorAll('a');
  mobileMenuLinks.forEach(link => {
    link.addEventListener('click', function(e) {
      // Only handle anchor links (not external)
      const href = link.getAttribute('href');
      if (href && href.startsWith('#')) {
        e.preventDefault();
        closeMobileMenu();
        setTimeout(() => {
          window.location.hash = href;
          focusHashTarget(href);
        }, 150); // Adjust delay as needed for your animation
      } else {
        // For external links, just close the menu
        closeMobileMenu();
      }
    });
  });

  // Close mobile menu when clicking outside
  document.addEventListener('click', function(event) {
    // If menu is open and click is outside both menu and toggle button
    if (!mobileMenu.classList.contains('hidden') &&
        !mobileMenu.contains(event.target) &&
        !menuToggle.contains(event.target)) {
      closeMobileMenu();
    }
  });

  // Close mobile menu on Escape and return focus to the toggle button
  document.addEventListener('keydown', function(event) {
    if (event.key === 'Escape' && !mobileMenu.classList.contains('hidden')) {
      closeMobileMenu();
      menuToggle.focus();
    }
  });
});

// Homepage carousels and embeds
(function () {
  var carouselLiveRegion = document.createElement('div');
  carouselLiveRegion.setAttribute('aria-live', 'polite');
  carouselLiveRegion.setAttribute('aria-atomic', 'true');
  carouselLiveRegion.className = 'sr-only';
  document.body.appendChild(carouselLiveRegion);

  function announceSlide(message) {
    carouselLiveRegion.textContent = message;
  }

  function initYouTubeCarousel() {
    let currentIndex = 0;
    let scrollTimer;
    let resizeTimer;
    let lastVisible = 0;

    const track = document.getElementById('yt-track');
    const dotsEl = document.getElementById('yt-dots');
    const ytSection = document.getElementById('yt-section');
    const prevButton = document.getElementById('yt-prev');
    const nextButton = document.getElementById('yt-next');
    const cards = Array.prototype.slice.call(document.querySelectorAll('.yt-card'));

    if (!track || !dotsEl || !ytSection || !prevButton || !nextButton || !cards.length) return;

    const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function visibleCount() {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 768) return 2;
      return 1;
    }

    function totalSlides() {
      return Math.max(1, cards.length - visibleCount() + 1);
    }

    function cardWidth() {
      return cards[0].getBoundingClientRect().width || 1;
    }

    function indexFromScroll() {
      return Math.min(totalSlides() - 1, Math.max(0, Math.round(track.scrollLeft / cardWidth())));
    }

    function buildDots() {
      dotsEl.innerHTML = '';
      const n = totalSlides();
      for (let i = 0; i < n; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Go to video ' + (i + 1));
        dot.addEventListener('click', function () { goTo(i); });
        dotsEl.appendChild(dot);
      }
      updateDots();
    }

    function updateDots() {
      dotsEl.querySelectorAll('button').forEach(function (dot, i) {
        dot.className = 'carousel-dot' + (i === currentIndex ? ' is-active' : '');
        if (i === currentIndex) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    }

    function pauseAllVideos() {
      track.querySelectorAll('.yt-card iframe').forEach(function (iframe) {
        try {
          iframe.contentWindow.postMessage('{"event":"command","func":"pauseVideo","args":""}', 'https://www.youtube.com');
        } catch (e) {}
      });
    }

    // Cards outside the view are hidden from screen readers and the Tab key.
    function updateSlideVisibility() {
      const vc = visibleCount();
      cards.forEach(function (card, i) {
        if (i >= currentIndex && i < currentIndex + vc) {
          card.removeAttribute('aria-hidden');
          card.removeAttribute('inert');
        } else {
          card.setAttribute('aria-hidden', 'true');
          card.setAttribute('inert', '');
        }
      });
    }

    function buildIframe(videoId) {
      const iframe = document.createElement('iframe');
      iframe.src = 'https://www.youtube.com/embed/' + videoId + '?autoplay=1&playsinline=1&rel=0&enablejsapi=1';
      iframe.className = 'w-full h-full';
      iframe.setAttribute('frameborder', '0');
      iframe.setAttribute('allow', 'accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share');
      iframe.setAttribute('allowfullscreen', '');
      iframe.setAttribute('title', 'YouTube video player');
      return iframe;
    }

    function setIndex(index, announce) {
      if (index === currentIndex) return;
      currentIndex = index;
      pauseAllVideos();
      updateDots();
      updateSlideVisibility();
      if (announce) announceSlide('Video ' + (currentIndex + 1) + ' of ' + totalSlides());
    }

    // Arrows and dots wrap around: past the last video slides back to the first.
    function goTo(index) {
      const n = totalSlides();
      if (index >= n) index = 0;
      if (index < 0) index = n - 1;
      track.scrollTo({ left: index * cardWidth(), behavior: reduceMotion ? 'auto' : 'smooth' });
      setIndex(index, true);
    }

    // Swipes, trackpad and shift+wheel scroll the track directly; keep dots in sync.
    track.addEventListener('scroll', function () {
      clearTimeout(scrollTimer);
      scrollTimer = setTimeout(function () { setIndex(indexFromScroll(), false); }, 80);
    }, { passive: true });

    // A plain vertical mouse wheel keeps scrolling the page; only sideways input moves the carousel.

    prevButton.addEventListener('click', function () { goTo(currentIndex - 1); });
    nextButton.addEventListener('click', function () { goTo(currentIndex + 1); });

    track.addEventListener('keydown', function (e) {
      if (e.target.closest('iframe')) return;
      if (e.key === 'ArrowRight') { e.preventDefault(); goTo(currentIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); goTo(currentIndex - 1); }
    });

    track.addEventListener('click', function (e) {
      const trigger = e.target.closest('.yt-player-trigger');
      if (!trigger) return;

      e.preventDefault();
      const videoContainer = trigger.closest('.yt-player-host');
      if (!videoContainer) return;

      pauseAllVideos();
      videoContainer.innerHTML = '';
      videoContainer.appendChild(buildIframe(trigger.dataset.videoId));
    });

    // Resizing (including the phone address bar showing or hiding) keeps the current video.
    function onResize() {
      const vc = visibleCount();
      if (vc !== lastVisible) {
        lastVisible = vc;
        currentIndex = Math.min(currentIndex, totalSlides() - 1);
        buildDots();
        updateSlideVisibility();
      }
      track.scrollTo({ left: currentIndex * cardWidth(), behavior: 'auto' });
    }

    window.addEventListener('resize', function () {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(onResize, 150);
    });

    track.classList.remove('grid', 'grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'gap-6');
    track.classList.add('yt-scroller');
    track.parentElement.style.overflow = 'visible';
    track.parentElement.style.paddingTop = '0';
    track.parentElement.style.marginTop = '0';
    cards.forEach(function (card) { card.style.width = ''; });
    document.querySelectorAll('.yt-js-only').forEach(function (el) { el.style.display = 'flex'; });
    ytSection.setAttribute('role', 'region');
    ytSection.setAttribute('aria-roledescription', 'carousel');
    ytSection.setAttribute('aria-label', 'YouTube videos');

    lastVisible = visibleCount();
    currentIndex = 0;
    buildDots();
    updateSlideVisibility();
    track.scrollLeft = 0;
  }

  function initTweetsCarousel() {
    let twIndex = 0;
    let twScrollTimer;
    let twResizeTimer;
    let twLastVisible = 0;

    const twTrack = document.getElementById('tw-track');
    const twDotsEl = document.getElementById('tw-dots');
    const twPrev = document.getElementById('tw-prev');
    const twNext = document.getElementById('tw-next');
    const twCarousel = document.getElementById('tw-carousel');
    const twCards = Array.prototype.slice.call(document.querySelectorAll('.tw-card'));

    if (!twTrack || !twDotsEl || !twPrev || !twNext || !twCarousel || !twCards.length) return;

    const twReduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function twVisibleCount() {
      if (window.innerWidth >= 1024) return 3;
      if (window.innerWidth >= 768) return 2;
      return 1;
    }

    function twTotalSlides() {
      return Math.max(1, twCards.length - twVisibleCount() + 1);
    }

    function twCardWidth() {
      return twCards[0].getBoundingClientRect().width || 1;
    }

    function twIndexFromScroll() {
      return Math.min(twTotalSlides() - 1, Math.max(0, Math.round(twTrack.scrollLeft / twCardWidth())));
    }

    function twBuildDots() {
      twDotsEl.innerHTML = '';
      const n = twTotalSlides();
      for (let i = 0; i < n; i++) {
        const dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Go to tweet ' + (i + 1));
        dot.addEventListener('click', function () { twGoTo(i); });
        twDotsEl.appendChild(dot);
      }
      twUpdateDots();
    }

    function twUpdateDots() {
      twDotsEl.querySelectorAll('button').forEach(function (dot, i) {
        dot.className = 'carousel-dot' + (i === twIndex ? ' is-active' : '');
        if (i === twIndex) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
    }

    // Tweets outside the view are hidden from screen readers and the Tab key.
    function twUpdateSlideVisibility() {
      const vc = twVisibleCount();
      twCards.forEach(function (card, i) {
        if (i >= twIndex && i < twIndex + vc) {
          card.removeAttribute('aria-hidden');
          card.removeAttribute('inert');
        } else {
          card.setAttribute('aria-hidden', 'true');
          card.setAttribute('inert', '');
        }
      });
    }

    function twSetIndex(index, announce) {
      if (index === twIndex) return;
      twIndex = index;
      twUpdateDots();
      twUpdateSlideVisibility();
      if (announce) announceSlide('Tweet ' + (twIndex + 1) + ' of ' + twTotalSlides());
    }

    // Arrows and dots wrap around: past the last tweet slides back to the first.
    function twGoTo(index) {
      const n = twTotalSlides();
      if (index >= n) index = 0;
      if (index < 0) index = n - 1;
      twTrack.scrollTo({ left: index * twCardWidth(), behavior: twReduceMotion ? 'auto' : 'smooth' });
      twSetIndex(index, true);
    }

    // Swipes, trackpad and shift+wheel scroll the track directly; keep dots in sync.
    twTrack.addEventListener('scroll', function () {
      clearTimeout(twScrollTimer);
      twScrollTimer = setTimeout(function () { twSetIndex(twIndexFromScroll(), false); }, 80);
    }, { passive: true });

    twPrev.addEventListener('click', function () { twGoTo(twIndex - 1); });
    twNext.addEventListener('click', function () { twGoTo(twIndex + 1); });

    twTrack.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') { e.preventDefault(); twGoTo(twIndex + 1); }
      if (e.key === 'ArrowLeft') { e.preventDefault(); twGoTo(twIndex - 1); }
    });

    // Resizing (including the phone address bar showing or hiding) keeps the current tweet.
    function twOnResize() {
      const vc = twVisibleCount();
      if (vc !== twLastVisible) {
        twLastVisible = vc;
        twIndex = Math.min(twIndex, twTotalSlides() - 1);
        twBuildDots();
        twUpdateSlideVisibility();
      }
      twTrack.scrollTo({ left: twIndex * twCardWidth(), behavior: 'auto' });
    }

    window.addEventListener('resize', function () {
      clearTimeout(twResizeTimer);
      twResizeTimer = setTimeout(twOnResize, 150);
    });

    twTrack.classList.remove('grid', 'grid-cols-1', 'md:grid-cols-2', 'lg:grid-cols-3', 'gap-6');
    twTrack.classList.add('tw-scroller');
    twTrack.parentElement.style.overflow = 'visible';
    twTrack.parentElement.style.paddingTop = '0';
    twTrack.parentElement.style.marginTop = '0';
    twCards.forEach(function (card) { card.style.width = ''; });
    document.querySelectorAll('.tw-js-only').forEach(function (el) { el.style.display = 'flex'; });
    twCarousel.setAttribute('role', 'region');
    twCarousel.setAttribute('aria-roledescription', 'carousel');
    twCarousel.setAttribute('aria-label', 'Tweets');

    twLastVisible = twVisibleCount();
    twIndex = 0;
    twBuildDots();
    twUpdateSlideVisibility();
    twTrack.scrollLeft = 0;
  }

  function initSmallcaseCarousel() {
    var scIndex = 0;
    var scScrollTimer;
    var scResizeTimer;

    var scTrack = document.getElementById('sc-track');
    var scDotsEl = document.getElementById('sc-dots');
    var scPrev = document.getElementById('sc-prev');
    var scNext = document.getElementById('sc-next');
    var scCarousel = document.getElementById('sc-carousel');
    var scCards = Array.prototype.slice.call(document.querySelectorAll('.sc-card'));
    var scTitle = document.getElementById('smallcase-plan-title');
    var scCopy = document.getElementById('smallcase-plan-copy');
    var scSubscribeLink = document.getElementById('smallcase-subscribe-link');

    if (!scTrack || !scDotsEl || !scPrev || !scNext || !scCarousel || !scTitle || !scCopy || !scSubscribeLink || !scCards.length) return;

    var scReduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    function scCardWidth() {
      return scCards[0].getBoundingClientRect().width || 1;
    }

    function scIndexFromScroll() {
      return Math.min(scCards.length - 1, Math.max(0, Math.round(scTrack.scrollLeft / scCardWidth())));
    }

    function scBuildDots() {
      scDotsEl.innerHTML = '';
      scCards.forEach(function (card, i) {
        var dot = document.createElement('button');
        dot.type = 'button';
        dot.setAttribute('aria-label', 'Go to plan ' + (i + 1) + ': ' + card.dataset.title);
        dot.addEventListener('click', function () { scGoTo(i); });
        scDotsEl.appendChild(dot);
      });
    }

    // Dots, heading, description, Subscribe link and screen-reader visibility follow the shown plan.
    function scRender() {
      scDotsEl.querySelectorAll('button').forEach(function (dot, i) {
        dot.className = 'carousel-dot carousel-dot-light' + (i === scIndex ? ' is-active' : '');
        if (i === scIndex) {
          dot.setAttribute('aria-current', 'true');
        } else {
          dot.removeAttribute('aria-current');
        }
      });
      var activeCard = scCards[scIndex];
      scTitle.textContent = activeCard.dataset.title;
      scCopy.textContent = activeCard.dataset.copy;
      scSubscribeLink.href = activeCard.dataset.href;
      scCards.forEach(function (card, i) {
        if (i === scIndex) {
          card.removeAttribute('aria-hidden');
          card.removeAttribute('inert');
        } else {
          card.setAttribute('aria-hidden', 'true');
          card.setAttribute('inert', '');
        }
      });
    }

    function scSetIndex(index, announce) {
      if (index === scIndex) return;
      scIndex = index;
      scRender();
      if (announce) announceSlide('Plan ' + (scIndex + 1) + ' of ' + scCards.length + ': ' + scCards[scIndex].dataset.title);
    }

    // Arrows and dots wrap around: past the last plan slides back to the first.
    function scGoTo(index) {
      var n = scCards.length;
      if (index >= n) index = 0;
      if (index < 0) index = n - 1;
      scTrack.scrollTo({ left: index * scCardWidth(), behavior: scReduceMotion ? 'auto' : 'smooth' });
      scSetIndex(index, true);
    }

    // Swipes and trackpad scroll the track directly; keep the plan details in sync.
    scTrack.addEventListener('scroll', function () {
      clearTimeout(scScrollTimer);
      scScrollTimer = setTimeout(function () { scSetIndex(scIndexFromScroll(), true); }, 80);
    }, { passive: true });

    scPrev.addEventListener('click', function () { scGoTo(scIndex - 1); });
    scNext.addEventListener('click', function () { scGoTo(scIndex + 1); });

    // Resizing keeps the current plan in view.
    window.addEventListener('resize', function () {
      clearTimeout(scResizeTimer);
      scResizeTimer = setTimeout(function () {
        scTrack.scrollTo({ left: scIndex * scCardWidth(), behavior: 'auto' });
      }, 150);
    });

    scTrack.classList.remove('grid', 'grid-cols-1');
    scTrack.classList.add('sc-scroller');
    scTrack.parentElement.style.overflow = 'visible';
    document.querySelectorAll('.sc-js-only').forEach(function (el) { el.style.display = 'flex'; });
    scCarousel.setAttribute('role', 'region');
    scCarousel.setAttribute('aria-roledescription', 'carousel');
    scCarousel.setAttribute('aria-label', 'Smallcase plans');

    scIndex = 0;
    scBuildDots();
    scRender();
    scTrack.scrollLeft = 0;
  }

  function onTweetsRendered() {
    document.querySelectorAll('.tw-skeleton').forEach(function (s) { s.remove(); });
    document.querySelectorAll('.tw-card blockquote').forEach(function (b) { b.style.display = ''; });
    equalizeTweetCards();
  }

  function equalizeTweetCards() {
    var cards = document.querySelectorAll('.tw-card > div');
    var maxH = 0;
    cards.forEach(function (card) {
      card.style.height = 'auto';
      if (card.offsetHeight > maxH) maxH = card.offsetHeight;
    });
    cards.forEach(function (card) { card.style.height = maxH + 'px'; });
  }

  function initTwitterWidgets() {
    if (!document.querySelector('.tw-card')) return;

    var twCheck = setInterval(function () {
      if (typeof twttr !== 'undefined' && twttr.events) {
        clearInterval(twCheck);
        twttr.events.bind('loaded', onTweetsRendered);
      }
    }, 200);

    setTimeout(onTweetsRendered, 6000);
    window.addEventListener('resize', function () {
      setTimeout(equalizeTweetCards, 300);
    });
  }

  function titleSmallcaseIframes() {
    function applyTitle(iframe) {
      if (iframe.title) return;
      var card = iframe.closest('.sc-card');
      var planName = card && card.dataset.title;
      iframe.title = planName ? 'Smallcase portfolio: ' + planName : 'Smallcase investment portfolio';
    }
    document.querySelectorAll('.smallcase-embed-frame iframe').forEach(applyTitle);
    var observer = new MutationObserver(function (mutations) {
      mutations.forEach(function (m) {
        m.addedNodes.forEach(function (node) {
          if (node.nodeType !== 1) return;
          if (node.tagName === 'IFRAME' && node.closest('.smallcase-embed-frame')) applyTitle(node);
          if (node.querySelectorAll) node.querySelectorAll('.smallcase-embed-frame iframe').forEach(applyTitle);
        });
      });
    });
    document.querySelectorAll('.smallcase-embed-frame').forEach(function (container) {
      observer.observe(container, { childList: true, subtree: true });
    });
  }

  initYouTubeCarousel();
  initTweetsCarousel();
  initSmallcaseCarousel();
  initTwitterWidgets();
  titleSmallcaseIframes();
})();
