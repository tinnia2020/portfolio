(() => {
  const book = document.querySelector('.boomii-sb');
  if (!book) return;
  const labels = JSON.parse(book.dataset.sbLabels);
  const find = selector => book.querySelector(selector);
  const all = selector => [...book.querySelectorAll(selector)];
  const toast = find('[data-sb-toast-box]');
  let toastTimer;
  function notify(message) {
    find('[data-sb-toast-content]').textContent = message;
    toast.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { toast.hidden = true; }, 4200);
  }
  find('[data-sb-close-toast]').addEventListener('click', () => { toast.hidden = true; clearTimeout(toastTimer); });
  all('[data-sb-copy]').forEach(button => button.addEventListener('click', async () => {
    const value = button.dataset.sbCopy;
    try {
      await navigator.clipboard.writeText(value);
      notify(`${labels.copy} ${value}`);
    } catch {
      const input = document.createElement('textarea');
      input.value = value;
      input.style.position = 'fixed';
      input.style.opacity = '0';
      document.body.append(input);
      input.select();
      const copied = document.execCommand('copy');
      input.remove();
      button.focus();
      notify(copied ? `${labels.copy} ${value}` : `${value} · ${labels.copyFail}`);
    }
  }));
  const actions = all('[data-sb-action]');
  find('[data-sb-button-state]').addEventListener('change', event => {
    actions.forEach(button => {
      button.disabled = event.target.value !== 'normal';
      button.dataset.loading = String(event.target.value === 'loading');
    });
  });
  actions.forEach(button => button.addEventListener('click', () => {
    find('[data-sb-action-status]').textContent = `${button.textContent.trim()} · ${labels.action}`;
  }));
  all('[data-sb-demo-click]').forEach(button => button.addEventListener('click', () => {
    button.closest('details')?.removeAttribute('open');
    notify(labels.action);
  }));
  all('.sb-popover').forEach(popover => popover.addEventListener('keydown', event => {
    if (event.key === 'Escape' && popover.open) {
      popover.open = false;
      popover.querySelector('summary').focus();
    }
  }));
  const stateInput = find('[data-sb-state-input]');
  const stateMessage = find('[data-sb-field-message]');
  find('[data-sb-field-state]').addEventListener('change', event => {
    const state = event.target.value;
    stateInput.dataset.state = state;
    stateInput.disabled = state === 'disabled';
    stateInput.readOnly = state === 'readonly';
    stateInput.setAttribute('aria-invalid', String(state === 'error'));
    stateMessage.dataset.state = state;
    stateMessage.textContent = labels[state];
  });
  find('[data-sb-upload]').addEventListener('change', event => {
    find('[data-sb-file-status]').textContent = event.target.files.length ? labels.file : labels.noFile;
  });
  const dashboard = find('.sb-dashboard-demo');
  const menu = find('[data-sb-menu]');
  menu.addEventListener('click', () => {
    const open = dashboard.classList.toggle('menu-open');
    menu.setAttribute('aria-expanded', String(open));
  });
  all('[data-sb-nav]').forEach(button => button.addEventListener('click', () => {
    all('[data-sb-nav]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
    const title = button.textContent.trim();
    find('[data-sb-nav-current]').textContent = title;
    find('[data-sb-nav-heading]').textContent = title;
  }));
  const tabs = all('.sb-tabs [role="tab"]');
  function selectTab(tab) {
    tabs.forEach(item => {
      const selected = item === tab;
      item.setAttribute('aria-selected', String(selected));
      item.tabIndex = selected ? 0 : -1;
      document.getElementById(item.getAttribute('aria-controls')).hidden = !selected;
    });
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener('click', () => selectTab(tab));
    tab.addEventListener('keydown', event => {
      const direction = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
      if (!direction && !['Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? tabs[0] : event.key === 'End' ? tabs[tabs.length - 1] : tabs[(index + direction + tabs.length) % tabs.length];
      selectTab(next);
      next.focus();
    });
  });
  let page = 1;
  const previous = find('[data-sb-prev]'), next = find('[data-sb-next]');
  function changePage(direction) {
    page = Math.max(1, Math.min(3, page + direction));
    previous.disabled = page === 1;
    next.disabled = page === 3;
    find('[data-sb-page]').textContent = `${page} / 3`;
  }
  previous.addEventListener('click', () => changePage(-1));
  next.addEventListener('click', () => changePage(1));
  find('[data-sb-filter]').addEventListener('input', event => {
    const query = event.target.value.trim().toLowerCase();
    const rows = all('[data-sb-row]');
    rows.forEach(row => { row.hidden = !row.textContent.toLowerCase().includes(query); });
    find('[data-sb-empty]').hidden = rows.some(row => !row.hidden);
  });
  all('[data-sb-day]').forEach(day => day.addEventListener('click', () => {
    all('[data-sb-day]').forEach(item => item.setAttribute('aria-pressed', String(item === day)));
    find('[data-sb-day-status]').textContent = `${labels.day} ${day.dataset.sbDay} · 60 ${labels.minutes}`;
  }));
  const dialog = find('[data-sb-dialog]');
  const openDialog = find('[data-sb-open-dialog]');
  openDialog.addEventListener('click', () => dialog.showModal());
  all('[data-sb-close-dialog]').forEach(button => button.addEventListener('click', () => dialog.close()));
  find('[data-sb-confirm-dialog]').addEventListener('click', () => { dialog.close(); notify(labels.dialog); });
  dialog.addEventListener('close', () => openDialog.focus());
  find('[data-sb-toast]').addEventListener('click', () => notify(labels.toast));
  find('[data-sb-loading-toggle]').addEventListener('click', event => {
    const skeleton = find('[data-sb-skeleton]');
    skeleton.hidden = !skeleton.hidden;
    find('[data-sb-loaded]').hidden = !skeleton.hidden;
    event.currentTarget.setAttribute('aria-pressed', String(!skeleton.hidden));
  });
  find('[data-sb-progress-input]').addEventListener('input', event => {
    find('[data-sb-progress]').value = Number(event.target.value);
    find('[data-sb-progress-value]').textContent = `${event.target.value}%`;
  });
  const form = find('[data-sb-form]');
  const message = find('[data-sb-compose-message]');
  const service = form.elements.service;
  const duration = form.elements.duration;
  function updatePreview() {
    const available = form.elements.available.checked;
    find('[data-sb-service-preview]').textContent = service.value.trim();
    find('[data-sb-duration-preview]').textContent = `${duration.value} ${labels.minutes}`;
    const availability = find('[data-sb-available-preview]');
    availability.textContent = available ? labels.available : labels.unavailable;
    availability.classList.toggle('green', available);
    availability.classList.toggle('red', !available);
  }
  form.addEventListener('submit', event => {
    event.preventDefault();
    const valid = service.value.trim() && duration.validity.valid && duration.value;
    service.setAttribute('aria-invalid', String(!service.value.trim()));
    duration.setAttribute('aria-invalid', String(!duration.validity.valid || !duration.value));
    if (!valid) {
      message.dataset.state = 'error';
      message.textContent = labels.invalid;
      return;
    }
    message.dataset.state = 'success';
    message.textContent = labels.toast;
    updatePreview();
    notify(labels.toast);
  });
  form.addEventListener('reset', () => {
    message.textContent = '';
    service.removeAttribute('aria-invalid');
    duration.removeAttribute('aria-invalid');
    setTimeout(updatePreview, 0);
  });
})();
