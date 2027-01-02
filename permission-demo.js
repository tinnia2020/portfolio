for (const demo of document.querySelectorAll('[data-permission-demo]')) {
  const frame = demo.querySelector('.permission-demo-frame');
  const poster = demo.querySelector('.permission-demo-poster');
  const ui = demo.querySelector('.permission-demo-ui');
  const controls = demo.querySelector('.permission-demo-controls');
  const toggle = demo.querySelector('.pd-toggle');
  const replay = demo.querySelector('.pd-replay');
  const timer = demo.querySelector('.permission-demo-time');
  const progress = timer.querySelector('progress');
  const clock = timer.querySelector('span');
  const cursor = demo.querySelector('.pd-cursor');
  const globals = demo.querySelector('[data-pd-global-status]');
  const actionStatus = demo.querySelector('[data-pd-action-status]');
  const scopeValue = demo.querySelector('[data-pd-scope-value]');
  const menu = demo.querySelector('[data-pd-menu]');
  const checkboxes = Object.fromEntries([...demo.querySelectorAll('[data-pd-check]')].map(el => [el.dataset.pdCheck, el]));
  const targets = Object.fromEntries([...demo.querySelectorAll('[data-pd-target]')].map(el => [el.dataset.pdTarget, el]));
  const motion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const duration = 15000;
  const cues = [
    { target:'mask-name', start:3000, click:3550 },
    { target:'mask-phone', start:4200, click:4700 },
    { target:'page', start:6000, click:6700 },
    { target:'action', start:10000, click:10350 },
    { target:'scope', start:10900, click:11300 },
    { target:'option', start:11600, click:12000 },
    { target:'update', start:13000, click:13750 },
  ];
  let elapsed = 0;
  let pendingFrame = null;
  let previousTime = null;
  let wantsPlayback = false;
  let started = false;
  let visible = false;
  let lastState = '';
  let optionPoint = null;

  function setData(element, property, value) {
    const text = String(value);
    if (element.dataset[property] !== text) element.dataset[property] = text;
  }

  function setText(element, value) {
    if (element.textContent !== value) element.textContent = value;
  }

  function targetPoint(target) {
    const box = target.getBoundingClientRect();
    const base = ui.getBoundingClientRect();
    const check = target.querySelector('.pd-check');
    const focus = check ? check.getBoundingClientRect() : box;
    const centerX = focus.left + focus.width / 2 - base.left;
    const centerY = focus.top + focus.height / 2 - base.top;
    return {x:centerX, y:centerY};
  }

  function drawCursor() {
    const currentIndex = cues.findLastIndex(cue => elapsed >= cue.start);
    if (currentIndex === -1 || elapsed >= duration) {
      setData(cursor, 'visible', false);
      return;
    }
    const cue = cues[currentIndex];
    // Keep the pointer where the option was clicked even after the dropdown closes.
    if (!menu.hidden) optionPoint = targetPoint(targets.option);
    const end = cue.target === 'option' && menu.hidden && optionPoint ? optionPoint : targetPoint(targets[cue.target]);
    const previousCue = cues[currentIndex - 1];
    const previousTarget = targets[previousCue?.target];
    const origin = previousCue?.target === 'option' && optionPoint ? optionPoint
      : previousTarget ? targetPoint(previousTarget) : {x:end.x - 35, y:end.y - 25};
    const t = Math.min(1, Math.max(0, (elapsed - cue.start) / (cue.click - cue.start)));
    const eased = t * t * (3 - 2 * t);
    cursor.style.transform = `translate3d(${origin.x + (end.x - origin.x) * eased}px, ${origin.y + (end.y - origin.y) * eased}px, 0)`;
    setData(cursor, 'visible', true);
    setData(cursor, 'clicking', elapsed >= cue.click && elapsed < cue.click + 230);
  }

  function render() {
    const name = elapsed >= cues[0].click;
    const phone = elapsed >= cues[1].click;
    const account = elapsed >= cues[2].click;
    const action = elapsed >= cues[3].click;
    const scopeOpen = elapsed >= cues[4].click && elapsed < cues[5].click;
    const specific = elapsed >= cues[5].click;
    const pressed = elapsed >= cues[6].click && elapsed < cues[6].click + 270;
    const stage = elapsed >= duration ? 'complete' : elapsed >= 13000 ? 'update' : elapsed >= 10000 ? 'configure' : elapsed >= 6000 ? 'page' : elapsed >= 3000 ? 'mask' : 'overview';
    const state = [name,phone,account,action,scopeOpen,specific,pressed,stage].join('|');
    if (state !== lastState) {
      lastState = state;
      setData(checkboxes.name, 'checked', name);
      setData(checkboxes.phone, 'checked', phone);
      setData(checkboxes.action, 'checked', action);
      setData(demo, 'page', account ? 'account' : 'mask');
      setData(demo, 'action', action);
      setData(demo, 'stage', stage);
      setText(globals, name || phone ? demo.dataset.pdPartialset : demo.dataset.pdUnset);
      setText(actionStatus, action ? demo.dataset.pdPartial : demo.dataset.pdNone);
      setText(scopeValue, specific ? demo.dataset.pdSpecific : demo.dataset.pdAll);
      menu.hidden = !scopeOpen;
      setData(targets.update, 'pressed', pressed);
    }
    progress.value = elapsed / 1000;
    setText(clock, `00:${String(Math.floor(elapsed / 1000)).padStart(2,'0')} / 00:15`);
    drawCursor();
  }

  function updateControls() {
    setData(toggle, 'playing', wantsPlayback);
    setText(toggle.querySelector('span'), wantsPlayback ? toggle.dataset.pdPause : toggle.dataset.pdPlay);
    toggle.disabled = elapsed >= duration;
  }

  function stop() {
    if (pendingFrame !== null) cancelAnimationFrame(pendingFrame);
    pendingFrame = null;
    previousTime = null;
    setData(demo, 'playing', false);
  }

  function canPlay() {
    return wantsPlayback && visible && !document.hidden && !motion.matches;
  }

  function tick(now) {
    pendingFrame = null;
    if (!canPlay()) { stop(); return; }
    if (previousTime !== null) elapsed = Math.min(duration, elapsed + now - previousTime);
    previousTime = now;
    render();
    if (elapsed >= duration) {
      wantsPlayback = false;
      stop();
      updateControls();
    } else pendingFrame = requestAnimationFrame(tick);
  }

  function sync() {
    if (canPlay()) {
      if (pendingFrame === null) {
        setData(demo, 'playing', true);
        pendingFrame = requestAnimationFrame(tick);
      }
    } else stop();
    updateControls();
  }

  function start() {
    stop();
    started = true;
    wantsPlayback = true;
    elapsed = 0;
    optionPoint = null;
    render();
    sync();
  }

  function onVisibility() {
    if (!started && visible && !document.hidden && !motion.matches) start();
    else sync();
  }

  function configureMotion() {
    if (motion.matches) {
      stop();
      wantsPlayback = false;
      ui.hidden = true;
      poster.hidden = false;
      controls.hidden = true;
      timer.hidden = true;
      return;
    }
    poster.hidden = true;
    ui.hidden = false;
    controls.hidden = false;
    timer.hidden = false;
    render();
    onVisibility();
  }

  toggle.addEventListener('click', () => {
    if (elapsed >= duration) return;
    started = true;
    wantsPlayback = !wantsPlayback;
    sync();
  });
  replay.addEventListener('click', start);
  document.addEventListener('visibilitychange', onVisibility);
  motion.addEventListener('change', configureMotion);
  window.addEventListener('resize', () => { if (!motion.matches) drawCursor(); });
  if ('IntersectionObserver' in window) {
    const headerHeight = document.querySelector('.site-header')?.offsetHeight || 0;
    new IntersectionObserver(entries => {
      const entry = entries[0];
      visible = entry.isIntersecting && entry.intersectionRatio >= 0.3;
      onVisibility();
    }, {rootMargin:`-${headerHeight}px 0px 0px 0px`, threshold:[0,0.3]}).observe(frame);
  } else visible = true;
  configureMotion();
}
