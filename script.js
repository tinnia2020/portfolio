const filters = document.querySelectorAll('.filter');
const projectCards = document.querySelectorAll('.project-card');
const filterStatus = document.querySelector('.filter-status');
const isChinese = document.documentElement.lang.toLowerCase().startsWith('zh');

document.querySelectorAll('[data-language-link]').forEach(link => {
  link.addEventListener('click', () => {
    if (window.location.hash) {
      const destination = new URL(link.href, window.location.href);
      destination.hash = window.location.hash;
      link.href = destination.href;
    }
  });
});

filters.forEach(button => {
  button.addEventListener('click', () => {
    filters.forEach(item => {
      const selected = item === button;
      item.classList.toggle('active', selected);
      item.setAttribute('aria-pressed', String(selected));
    });
    const category = button.dataset.filter;
    let count = 0;
    projectCards.forEach(card => {
      card.hidden = category !== 'all' && category !== card.dataset.category;
      if (!card.hidden) count += 1;
    });
    filterStatus.textContent = isChinese
      ? `顯示 ${count} 件作品`
      : `Showing ${count} ${count === 1 ? 'project' : 'projects'}`;
  });
});

document.querySelectorAll('[data-process]').forEach(process => {
  const tabs = Array.from(process.querySelectorAll('.process-tab'));

  function selectStep(selected) {
    tabs.forEach(tab => {
      const active = tab === selected;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    });
  }

  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      selectStep(tab);
      const panel = document.getElementById(tab.getAttribute('aria-controls'));
      const panelTop = panel.getBoundingClientRect().top;
      const headerBottom = document.querySelector('.site-header')?.getBoundingClientRect().bottom ?? 0;
      if (panelTop < Math.max(0, headerBottom) || panelTop > window.innerHeight - 100) {
        panel.scrollIntoView({ block: 'start' });
      }
    });
    tab.addEventListener('keydown', event => {
      let nextIndex;
      if (event.key === 'ArrowDown' || event.key === 'ArrowRight') {
        nextIndex = (index + 1) % tabs.length;
      } else if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') {
        nextIndex = (index + tabs.length - 1) % tabs.length;
      } else if (event.key === 'Home') {
        nextIndex = 0;
      } else if (event.key === 'End') {
        nextIndex = tabs.length - 1;
      } else {
        return;
      }
      event.preventDefault();
      selectStep(tabs[nextIndex]);
      tabs[nextIndex].focus();
    });
  });
});

document.querySelectorAll('[data-ai-review]').forEach(demo => {
  const panel = demo.closest('.process-panel');
  const frame = demo.querySelector('.review-frame');
  const controls = demo.querySelector('.review-controls');
  const toggle = demo.querySelector('.review-toggle');
  const replay = demo.querySelector('.review-replay');
  const time = demo.querySelector('.review-time');
  const progress = time.querySelector('progress');
  const clock = time.querySelector('span');
  const scenes = {
    prompt: demo.querySelector('.review-prompt'),
    response: demo.querySelector('.review-response'),
    report: demo.querySelector('.review-report')
  };
  const pending = demo.querySelector('.review-pending');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 10000;
  let elapsed = 0;
  let frameRequest = null;
  let previousTime = null;
  let started = false;
  let wantsPlayback = false;
  let inView = false;

  function render() {
    const stage = elapsed < 3000 ? 'prompt'
      : elapsed < 5000 ? 'response'
      : elapsed < 7000 ? 'report'
      : elapsed < 8100 ? 'focus-one'
      : elapsed < 9200 ? 'focus-two' : 'complete';
    const scene = stage === 'prompt' || stage === 'response' ? stage : 'report';
    if (demo.dataset.stage !== stage) {
      demo.dataset.stage = stage;
      Object.entries(scenes).forEach(([name, element]) => {
        element.setAttribute('aria-hidden', String(name !== scene));
      });
    }
    const pendingHidden = String(stage !== 'complete');
    if (pending.getAttribute('aria-hidden') !== pendingHidden) pending.setAttribute('aria-hidden', pendingHidden);
    const seconds = Math.floor(elapsed / 1000);
    if (progress.value !== seconds) {
      progress.value = seconds;
      clock.textContent = `00:${String(seconds).padStart(2, '0')} / 00:10`;
    }
  }

  function updateControls() {
    const complete = elapsed >= duration;
    toggle.dataset.playing = String(wantsPlayback);
    toggle.querySelector('span').textContent = wantsPlayback ? toggle.dataset.reviewPauseLabel : toggle.dataset.reviewPlayLabel;
    toggle.disabled = complete;
  }

  function stopClock() {
    if (frameRequest !== null) cancelAnimationFrame(frameRequest);
    frameRequest = null;
    previousTime = null;
    demo.dataset.playing = 'false';
  }

  function canPlay() {
    return wantsPlayback && !panel.hidden && !document.hidden && inView && !reducedMotion.matches;
  }

  function tick(now) {
    frameRequest = null;
    if (!canPlay()) {
      stopClock();
      return;
    }
    if (previousTime !== null) elapsed = Math.min(duration, elapsed + now - previousTime);
    previousTime = now;
    render();
    if (elapsed >= duration) {
      wantsPlayback = false;
      stopClock();
      updateControls();
      return;
    }
    frameRequest = requestAnimationFrame(tick);
  }

  function syncPlayback() {
    if (canPlay()) {
      if (frameRequest === null) {
        demo.dataset.playing = 'true';
        frameRequest = requestAnimationFrame(tick);
      }
    } else {
      stopClock();
    }
    updateControls();
  }

  function playFromStart() {
    stopClock();
    started = true;
    elapsed = 0;
    wantsPlayback = true;
    render();
    // Restart the send gesture even when Replay is pressed during the opening scene.
    demo.querySelector('.review-send').getAnimations().forEach(animation => { animation.currentTime = 0; });
    syncPlayback();
  }

  function finish() {
    stopClock();
    wantsPlayback = false;
    elapsed = duration;
    render();
    updateControls();
  }

  function maybeAutoplay() {
    if (!started && !panel.hidden && !document.hidden && inView && !reducedMotion.matches) {
      playFromStart();
    } else {
      syncPlayback();
    }
  }

  function configureMotion() {
    controls.hidden = reducedMotion.matches;
    time.hidden = reducedMotion.matches;
    if (reducedMotion.matches) {
      finish();
    } else if (!started) {
      elapsed = 0;
      render();
      maybeAutoplay();
    }
  }

  toggle.addEventListener('click', () => {
    if (elapsed >= duration) return;
    started = true;
    wantsPlayback = !wantsPlayback;
    syncPlayback();
  });
  replay.addEventListener('click', playFromStart);
  document.addEventListener('visibilitychange', maybeAutoplay);
  reducedMotion.addEventListener('change', configureMotion);

  // Switching away from step 04 stops its playback and leaves the report ready to read.
  new MutationObserver(() => {
    if (panel.hidden) {
      if (started) finish();
      else stopClock();
      inView = false;
    } else {
      maybeAutoplay();
    }
  }).observe(panel, { attributes: true, attributeFilter: ['hidden'] });

  const headerHeight = document.querySelector('.site-header')?.offsetHeight ?? 0;
  new IntersectionObserver(entries => {
    inView = entries[0].isIntersecting && entries[0].intersectionRatio >= 0.35;
    maybeAutoplay();
  }, { rootMargin: `-${headerHeight}px 0px 0px 0px`, threshold: [0, 0.35] }).observe(frame);

  configureMotion();
});

const zoomButtons = document.querySelectorAll('.zoomable');
if (zoomButtons.length > 0) {
  const lightbox = document.createElement('dialog');
  lightbox.className = 'lightbox';
  lightbox.setAttribute('aria-label', isChinese ? '放大作品畫面' : 'Enlarged project image');
  lightbox.innerHTML = `<div class="lightbox-bar"><span class="lightbox-caption"></span><button class="lightbox-close" type="button">${isChinese ? '關閉' : 'Close'} <svg class="site-icon site-icon--close" width="24" height="24" viewBox="0 0 24 24" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></div><img alt="">`;
  document.body.append(lightbox);
  const enlargedImage = lightbox.querySelector('img');
  const closeButton = lightbox.querySelector('button');
  let previousFocus;
  zoomButtons.forEach(button => {
    button.addEventListener('click', () => {
      const image = button.querySelector('img');
      previousFocus = button;
      enlargedImage.src = image.src;
      enlargedImage.alt = image.alt;
      lightbox.querySelector('.lightbox-caption').textContent = image.alt;
      lightbox.showModal();
      closeButton.focus();
    });
  });
  closeButton.addEventListener('click', () => lightbox.close());
  lightbox.addEventListener('click', event => {
    if (event.target === lightbox) lightbox.close();
  });
  lightbox.addEventListener('close', () => previousFocus?.focus());
}

// Additional work uses native horizontal scrolling, with controls for keyboard and pointer users.
document.querySelectorAll('[data-carousel]').forEach(carousel => {
  const track = carousel.querySelector('[data-carousel-track]');
  const previous = carousel.querySelector('[data-prev]');
  const next = carousel.querySelector('[data-next]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const move = direction => {
    const first = track.firstElementChild;
    const gap = parseFloat(getComputedStyle(track).columnGap) || 0;
    track.scrollBy({ left: direction * (first.getBoundingClientRect().width + gap), behavior: motion.matches ? 'instant' : 'smooth' });
  };
  const update = () => {
    previous.disabled = track.scrollLeft <= 2;
    next.disabled = track.scrollLeft >= track.scrollWidth - track.clientWidth - 2;
  };
  previous.addEventListener('click', () => move(-1));
  next.addEventListener('click', () => move(1));
  track.addEventListener('keydown', event => {
    if (event.target !== track) return;
    if (event.key === 'ArrowRight' || event.key === 'ArrowLeft') {
      event.preventDefault();
      move(event.key === 'ArrowRight' ? 1 : -1);
    }
  });
  track.addEventListener('scroll', update, { passive: true });
  window.addEventListener('resize', update);
  update();
});

// Play the real lobby recording only while its cover is visible.
document.querySelectorAll('[data-motion-cover]').forEach(card => {
  if (!('IntersectionObserver' in window)) return;
  const video = card.querySelector('video');
  const toggle = card.querySelector('[data-motion-toggle]');
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  let visible = false;
  let manuallyPaused = false;
  let unavailable = false;

  video.muted = true;
  video.defaultMuted = true;

  function showPlaying(playing) {
    toggle.classList.toggle('is-playing', playing);
    const label = playing ? toggle.dataset.pauseLabel : toggle.dataset.playLabel;
    toggle.setAttribute('aria-label', label);
    toggle.title = label;
  }

  function shouldPlay() {
    return visible && !document.hidden && !motion.matches && !manuallyPaused && !unavailable;
  }

  function updatePlayback() {
    toggle.hidden = motion.matches || unavailable;
    if (!shouldPlay()) {
      video.pause();
      showPlaying(false);
      return;
    }
    if (!video.getAttribute('src')) video.src = video.dataset.motionSrc;
    video.play().catch(() => showPlaying(false));
  }

  video.addEventListener('playing', () => {
    if (!shouldPlay()) {
      video.pause();
      return;
    }
    card.classList.add('has-motion-frame');
    showPlaying(true);
  });
  video.addEventListener('pause', () => showPlaying(false));
  video.addEventListener('error', () => {
    unavailable = true;
    card.classList.remove('has-motion-frame');
    updatePlayback();
  });
  toggle.addEventListener('click', () => {
    manuallyPaused = !video.paused;
    updatePlayback();
  });
  const observer = new IntersectionObserver(([entry]) => {
    visible = entry.isIntersecting && entry.intersectionRatio >= 0.35;
    updatePlayback();
  }, { threshold: 0.35 });
  observer.observe(video.parentElement);
  motion.addEventListener('change', updatePlayback);
  document.addEventListener('visibilitychange', updatePlayback);
  updatePlayback();
});

// A local-only illustration of Draw & Chat's color, brush and undo interactions.
document.querySelectorAll('[data-draw-demo]').forEach(demo => {
  const canvas = demo.querySelector('canvas');
  const context = canvas.getContext('2d');
  const colors = [...demo.querySelectorAll('.draw-color')];
  const brush = demo.querySelector('[data-draw-brush]');
  const size = demo.querySelector('[data-draw-size]');
  const sizeOutput = demo.querySelector('[data-draw-size-output]');
  const undo = demo.querySelector('[data-draw-undo]');
  const clear = demo.querySelector('[data-draw-clear]');
  let color = colors[0].dataset.color;
  let activeStroke = null;
  let activePointer = null;
  const strokes = [];

  function renderStroke(stroke) {
    const { points } = stroke;
    if (!points.length) return;
    context.save();
    context.strokeStyle = stroke.color;
    context.fillStyle = stroke.color;
    context.lineCap = 'round';
    context.lineJoin = 'round';
    context.lineWidth = stroke.brush === 'pencil' ? Math.max(1, stroke.size / 2) : stroke.size;
    context.globalAlpha = stroke.brush === 'marker' ? 0.5 : stroke.brush === 'pencil' ? 0.75 : 1;
    context.beginPath();
    if (points.length === 1) {
      context.arc(points[0].x, points[0].y, context.lineWidth / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(points[0].x, points[0].y);
      points.slice(1).forEach(point => context.lineTo(point.x, point.y));
      context.stroke();
    }
    context.restore();
  }

  function redraw() {
    context.clearRect(0, 0, canvas.width, canvas.height);
    strokes.forEach(renderStroke);
    if (activeStroke) renderStroke(activeStroke);
    undo.disabled = !strokes.length;
    clear.disabled = !strokes.length && !activeStroke;
  }

  function point(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (event.clientX - rect.left) * canvas.width / rect.width,
      y: (event.clientY - rect.top) * canvas.height / rect.height
    };
  }

  function finishStroke() {
    if (activeStroke) strokes.push(activeStroke);
    activeStroke = null;
    activePointer = null;
    redraw();
  }

  colors.forEach(button => button.addEventListener('click', () => {
    color = button.dataset.color;
    colors.forEach(option => option.setAttribute('aria-pressed', String(option === button)));
  }));
  size.addEventListener('input', () => { sizeOutput.value = size.value; });
  canvas.addEventListener('pointerdown', event => {
    if (activePointer !== null || (event.pointerType === 'mouse' && event.button !== 0)) return;
    event.preventDefault();
    activePointer = event.pointerId;
    canvas.setPointerCapture(event.pointerId);
    activeStroke = { color, brush: brush.value, size: Number(size.value), points: [point(event)] };
    redraw();
  });
  canvas.addEventListener('pointermove', event => {
    if (event.pointerId !== activePointer || !activeStroke) return;
    activeStroke.points.push(point(event));
    redraw();
  });
  ['pointerup', 'pointercancel', 'lostpointercapture'].forEach(name => {
    canvas.addEventListener(name, event => { if (event.pointerId === activePointer) finishStroke(); });
  });
  canvas.addEventListener('keydown', event => {
    if (event.key !== 'Enter' || activeStroke) return;
    event.preventDefault();
    const y = 60 + (strokes.length % 5) * 42;
    strokes.push({color, brush: brush.value, size: Number(size.value), points: [
      {x: 55, y}, {x: 100, y: y - 14}, {x: 145, y: y + 14}, {x: 190, y}
    ]});
    redraw();
  });
  undo.addEventListener('click', () => { strokes.pop(); redraw(); });
  clear.addEventListener('click', () => { strokes.length = 0; activeStroke = null; activePointer = null; redraw(); });
  redraw();
});
