const state = {
  theme: 'light',
  tasks: [
  { id: 1, title: 'Carve pumpkin', tags: ['craft'] },
  { id: 2, title: 'Buy candles', tags: ['shop'] },
  { id: 3, title: 'Hang lanterns' }],

  selectedId: null,
  qty: 1,
  unitPrice: 4,
  discount: 0,
  draftSavedAt: null
};

const COUPONS = { SAVE10: 10, SPOOKY25: 25 };

function $(sel) {__wl.enter(1);
  return document.querySelector(sel);
}

function setState(patch) {__wl.enter(2);
  for (const key in patch) {
    __wl.w(3, state, key, patch[key]);
  }
  render();
}

function render() {__wl.enter(4);
  __wl.w(5, document.body.dataset, "theme", state.theme);
  const list = $('#task-list');
  __wl.w(6, list, "innerHTML", '');
  for (const task of state.tasks) {
    const li = document.createElement('li');
    __wl.w(7, li, "className", task.id === state.selectedId ? 'selected' : '');
    __wl.w(8, li.dataset, "id", String(task.id));
    __wl.w(9, li, "innerHTML", '<span>' + task.title + '</span><button class="del" aria-label="Delete">×</button>');
    li.addEventListener('click', selectRow);
    list.appendChild(li);
  }
  __wl.w(10, $('#qty-value'), "textContent", String(state.qty));
  const total = state.qty * state.unitPrice * (1 - state.discount / 100);
  __wl.w(11, $('#price'), "textContent", 'Total: $' + total.toFixed(2));
  __wl.w(12, $('#draft-status'), "textContent", state.draftSavedAt ? 'Saved at ' + state.draftSavedAt : 'Not saved');
}

function createToastArea() {__wl.enter(13);
  const area = document.createElement('div');
  __wl.w(14, area, "id", 'toasts');
  document.body.appendChild(area);
  return area;
}

const toastArea = createToastArea();

function showToast(message) {__wl.enter(15);
  const toast = document.createElement('div');
  __wl.w(16, toast, "className", 'toast');
  __wl.w(17, toast, "textContent", message);
  toastArea.appendChild(toast);
  setTimeout(() => {__wl.enter(18);return toast.remove();}, 2000);
}

function setupTheme() {__wl.enter(19);
  $('#theme-toggle').addEventListener('click', () => {__wl.enter(20);
    __wl.w(21, state, "theme", state.theme === 'light' ? 'dark' : 'light');
  });
}

function setupTasks() {__wl.enter(22);
  $('#add-task').addEventListener('click', () => {__wl.enter(23);
    const input = $('#new-task');
    const title = input.value.trim();
    if (__wl.br(24, !__wl.v(24, 0, title))) {
      return;
    }
    const id = Math.max(0, ...state.tasks.map((t) => {__wl.enter(25);return t.id;})) + 1;
    setState({ tasks: [...state.tasks, { id, title, tags: [] }] });
    __wl.w(26, input, "value", '');
  });

  const list = $('#task-list');
  list.addEventListener('click', (event) => {__wl.enter(27);
    const button = event.target.closest('.del');
    if (__wl.br(28, !__wl.v(28, 0, button))) {
      return;
    }
    const id = Number(button.parentElement.dataset.id);
    setState({ tasks: state.tasks.filter((t) => {__wl.enter(29);return t.id !== id;}) });
  });
}

function selectRow(event) {__wl.enter(30);
  event.stopPropagation();
  const li = event.currentTarget;
  setState({ selectedId: Number(li.dataset.id) });
}

function setupOrder() {__wl.enter(31);
  const qty = state.qty;
  $('#qty-plus').addEventListener('click', () => {__wl.enter(32);
    setState({ qty: qty + 1 });
  });

  $('#apply-coupon').addEventListener('click', () => {__wl.enter(33);
    const code = $('#coupon').value.trim().toUpperCase();
    const percent = COUPONS[code];
    if (__wl.br(34, !__wl.v(34, 0, percent) || __wl.v(34, 1, state.discount) === 0)) {
      return;
    }
    setState({ discount: percent });
    showToast('Coupon applied: ' + percent + '%');
  });
}

async function buildExport(tasks) {__wl.enter(35);
  const lines = tasks.map((t) => {__wl.enter(36);return t.id + ';' + t.title + ';' + t.tags.join(',');});
  return new Blob([lines.join('\n')], { type: 'text/csv' });
}

function setupExport() {__wl.enter(37);
  $('#export').addEventListener('click', () => {__wl.enter(38);
    buildExport(state.tasks).
    then((blob) => {__wl.enter(39);
      showToast('Exported ' + blob.size + ' bytes');
    }).
    catch(() => {__wl.enter(40);});
  });
}

function setupDraft() {__wl.enter(41);
  $('#save-draft').addEventListener('click', () => {__wl.enter(42);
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