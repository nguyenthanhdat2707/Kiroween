window.__wl_meta = {
 "file": "app.js",
 "fns": {
  "1": {
   "name": "$",
   "line": 17,
   "endLine": 19,
   "async": false,
   "captures": []
  },
  "2": {
   "name": "setState",
   "line": 21,
   "endLine": 26,
   "async": false,
   "captures": []
  },
  "4": {
   "name": "render",
   "line": 28,
   "endLine": 44,
   "async": false,
   "captures": []
  },
  "13": {
   "name": "createToastArea",
   "line": 46,
   "endLine": 51,
   "async": false,
   "captures": []
  },
  "15": {
   "name": "showToast",
   "line": 55,
   "endLine": 61,
   "async": false,
   "captures": []
  },
  "18": {
   "name": null,
   "line": 60,
   "endLine": 60,
   "async": false,
   "captures": [
    {
     "name": "toast",
     "line": 56,
     "kind": "const",
     "src": "const toast = document.createElement('div');"
    }
   ]
  },
  "19": {
   "name": "setupTheme",
   "line": 63,
   "endLine": 67,
   "async": false,
   "captures": []
  },
  "20": {
   "name": null,
   "line": 64,
   "endLine": 66,
   "async": false,
   "captures": []
  },
  "22": {
   "name": "setupTasks",
   "line": 69,
   "endLine": 90,
   "async": false,
   "captures": []
  },
  "23": {
   "name": null,
   "line": 70,
   "endLine": 79,
   "async": false,
   "captures": []
  },
  "25": {
   "name": null,
   "line": 76,
   "endLine": 76,
   "async": false,
   "captures": []
  },
  "27": {
   "name": null,
   "line": 82,
   "endLine": 89,
   "async": false,
   "captures": []
  },
  "29": {
   "name": null,
   "line": 88,
   "endLine": 88,
   "async": false,
   "captures": [
    {
     "name": "id",
     "line": 87,
     "kind": "const",
     "src": "const id = Number(button.parentElement.dataset.id);"
    }
   ]
  },
  "30": {
   "name": "selectRow",
   "line": 92,
   "endLine": 96,
   "async": false,
   "captures": []
  },
  "31": {
   "name": "setupOrder",
   "line": 98,
   "endLine": 113,
   "async": false,
   "captures": []
  },
  "32": {
   "name": null,
   "line": 100,
   "endLine": 102,
   "async": false,
   "captures": [
    {
     "name": "qty",
     "line": 99,
     "kind": "const",
     "src": "const qty = state.qty;"
    }
   ]
  },
  "33": {
   "name": null,
   "line": 104,
   "endLine": 112,
   "async": false,
   "captures": []
  },
  "35": {
   "name": "buildExport",
   "line": 115,
   "endLine": 118,
   "async": true,
   "captures": []
  },
  "36": {
   "name": null,
   "line": 116,
   "endLine": 116,
   "async": false,
   "captures": []
  },
  "37": {
   "name": "setupExport",
   "line": 120,
   "endLine": 128,
   "async": false,
   "captures": []
  },
  "38": {
   "name": null,
   "line": 121,
   "endLine": 127,
   "async": false,
   "captures": []
  },
  "39": {
   "name": null,
   "line": 123,
   "endLine": 125,
   "async": false,
   "captures": []
  },
  "40": {
   "name": null,
   "line": 126,
   "endLine": 126,
   "async": false,
   "captures": []
  },
  "41": {
   "name": "setupDraft",
   "line": 130,
   "endLine": 136,
   "async": false,
   "captures": []
  },
  "42": {
   "name": null,
   "line": 131,
   "endLine": 135,
   "async": false,
   "captures": []
  }
 },
 "branches": {
  "24": {
   "line": 73,
   "src": "!title",
   "exits": true,
   "leaves": [
    "title"
   ]
  },
  "28": {
   "line": 84,
   "src": "!button",
   "exits": true,
   "leaves": [
    "button"
   ]
  },
  "34": {
   "line": 107,
   "src": "!percent || state.discount === 0",
   "exits": true,
   "leaves": [
    "percent",
    "state.discount"
   ]
  }
 },
 "writes": {
  "3": {
   "line": 23,
   "src": "state[key] = patch[key]"
  },
  "5": {
   "line": 29,
   "src": "document.body.dataset.theme = state.theme"
  },
  "6": {
   "line": 31,
   "src": "list.innerHTML = ''"
  },
  "7": {
   "line": 34,
   "src": "li.className = task.id === state.selectedId ? 'selected' : ''"
  },
  "8": {
   "line": 35,
   "src": "li.dataset.id = String(task.id)"
  },
  "9": {
   "line": 36,
   "src": "li.innerHTML = '<span>' + task.title + '</span><button class=\"del\" aria-label=\"Delete\">×</button>'"
  },
  "10": {
   "line": 40,
   "src": "$('#qty-value').textContent = String(state.qty)"
  },
  "11": {
   "line": 42,
   "src": "$('#price').textContent = 'Total: $' + total.toFixed(2)"
  },
  "12": {
   "line": 43,
   "src": "$('#draft-status').textContent = state.draftSavedAt ? 'Saved at ' + state.draftSavedAt : 'Not saved'"
  },
  "14": {
   "line": 48,
   "src": "area.id = 'toasts'"
  },
  "16": {
   "line": 57,
   "src": "toast.className = 'toast'"
  },
  "17": {
   "line": 58,
   "src": "toast.textContent = message"
  },
  "21": {
   "line": 65,
   "src": "state.theme = state.theme === 'light' ? 'dark' : 'light'"
  },
  "26": {
   "line": 78,
   "src": "input.value = ''"
  }
 },
 "catches": {}
};
