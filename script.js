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
