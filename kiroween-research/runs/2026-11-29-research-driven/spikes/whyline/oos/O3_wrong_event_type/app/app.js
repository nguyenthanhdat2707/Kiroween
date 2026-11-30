const state = {
  theme: 'light',
  tasks: [
    { id: 1, title: 'Carve pumpkin', tags: ['craft'] },
    { id: 2, title: 'Buy candles', tags: ['shop'] },
    { id: 3, title: 'Hang lanterns' },
  ],
  selectedId: null,
  qty: 1,
  unitPrice: 4,
  discount: 0,
  draftSavedAt: null,
};

const COUPONS = { SAVE10: 10, SPOOKY25: 25 };

function $(sel) {
  return document.querySelector(sel);
}

function setState(patch) {
  for (const key in patch) {
    state[key] = patch[key];
  }
  render();
}

function render() {
  document.body.dataset.theme = state.theme;
  const list = $('#task-list');
  list.innerHTML = '';
  for (const task of state.tasks) {
    const li = document.createElement('li');
    li.className = task.id === state.selectedId ? 'selected' : '';
    li.dataset.id = String(task.id);
    li.innerHTML = '<span>' + task.title + '</span><button class="del" aria-label="Delete">×</button>';
    li.addEventListener('click', selectRow);
    list.appendChild(li);
  }
  $('#qty-value').textContent = String(state.qty);
  const total = state.qty * state.unitPrice * (1 - state.discount / 100);
  $('#price').textContent = 'Total: $' + total.toFixed(2);
  $('#draft-status').textContent = state.draftSavedAt ? 'Saved at ' + state.draftSavedAt : 'Not saved';
}

function createToastArea() {
  const area = document.createElement('div');
  area.id = 'toasts';
  document.body.appendChild(area);
  return area;
}

const toastArea = createToastArea();

function showToast(message) {
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.textContent = message;
  toastArea.appendChild(toast);
  setTimeout(() => toast.remove(), 2000);
}

function setupTheme() {
  $('#theme-toggle').addEventListener('click', () => {
    setState({ theme: state.theme === 'light' ? 'dark' : 'light' });
  });
}

function setupTasks() {
  $('#add-task').addEventListener('submit', () => {
    const input = $('#new-task');
    const title = input.value.trim();
    if (!title) {
      return;
    }
    const id = Math.max(0, ...state.tasks.map((t) => t.id)) + 1;
    setState({ tasks: [...state.tasks, { id, title, tags: [] }] });
    input.value = '';
  });

  const list = $('#task-list');
  list.addEventListener('click', (event) => {
    const button = event.target.closest('.del');
    if (!button) {
      return;
    }
    const id = Number(button.parentElement.dataset.id);
    setState({ tasks: state.tasks.filter((t) => t.id !== id) });
  });
}

function selectRow(event) {
  event.stopPropagation();
  const li = event.currentTarget;
  setState({ selectedId: Number(li.dataset.id) });
}

function setupOrder() {
  const qty = state.qty;
  $('#qty-plus').addEventListener('click', () => {
    setState({ qty: qty + 1 });
  });

  $('#apply-coupon').addEventListener('click', () => {
    const code = $('#coupon').value.trim().toUpperCase();
    const percent = COUPONS[code];
    if (!percent || state.discount === 0) {
      return;
    }
    setState({ discount: percent });
    showToast('Coupon applied: ' + percent + '%');
  });
}

async function buildExport(tasks) {
  const lines = tasks.map((t) => t.id + ';' + t.title + ';' + t.tags.join(','));
  return new Blob([lines.join('\n')], { type: 'text/csv' });
}

function setupExport() {
  $('#export').addEventListener('click', () => {
    buildExport(state.tasks)
      .then((blob) => {
        showToast('Exported ' + blob.size + ' bytes');
      })
      .catch(() => {});
  });
}

function setupDraft() {
  $('#save-draft').addEventListener('click', () => {
    const time = new Date().toLocaleTimeString();
    setState({ draftSavedAt: time });
    showToast('Draft saved');
  });
}

setupTheme();
setupTasks();
setupOrder();
setupExport();
setupDraft();
render();
