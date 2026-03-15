const editor = document.getElementById('editor');
const preview = document.getElementById('preview');

// --- Markdown preview ---

marked.setOptions({ breaks: true });

function updatePreview() {
  preview.innerHTML = marked.parse(editor.value || '');
}

editor.addEventListener('input', updatePreview);

// --- Print ---

document.getElementById('print-btn').addEventListener('click', () => {
  window.print();
});

// --- Insertion helpers ---

/**
 * Wrap selected text with a prefix and suffix (inline syntax).
 * If no selection, place cursor between the markers.
 */
function wrapSelection(prefix, suffix) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const selected = editor.value.slice(start, end);
  const replacement = prefix + selected + suffix;

  insertAtSelection(replacement);

  // Place cursor: if there was a selection keep it highlighted, otherwise
  // position cursor between the markers.
  if (selected.length === 0) {
    const cursor = start + prefix.length;
    editor.setSelectionRange(cursor, cursor);
  } else {
    editor.setSelectionRange(start, start + replacement.length);
  }
}

/**
 * Prepend a line prefix to every selected line (block syntax).
 * If the line already starts with the prefix, remove it (toggle).
 */
function prefixLines(prefix) {
  const start = editor.selectionStart;
  const end = editor.selectionEnd;
  const value = editor.value;

  // Find the start of the first selected line
  const lineStart = value.lastIndexOf('\n', start - 1) + 1;
  // Find the end of the last selected line
  const lineEnd = value.indexOf('\n', end);
  const blockEnd = lineEnd === -1 ? value.length : lineEnd;

  const block = value.slice(lineStart, blockEnd);
  const lines = block.split('\n');

  // Toggle: if all lines already have the prefix, remove it; otherwise add it
  const allPrefixed = lines.every(line => line.startsWith(prefix));
  const newLines = lines.map(line =>
    allPrefixed ? line.slice(prefix.length) : prefix + line
  );
  const newBlock = newLines.join('\n');

  editor.setRangeText(newBlock, lineStart, blockEnd, 'select');
  editor.focus();
}

/** Replace the current selection (or insert at cursor) with text. */
function insertAtSelection(text) {
  editor.setRangeText(text, editor.selectionStart, editor.selectionEnd, 'end');
  editor.focus();
}

// --- Toolbar actions ---

const actions = {
  bold() {
    wrapSelection('**', '**');
  },
  italic() {
    wrapSelection('*', '*');
  },
  code() {
    const selected = editor.value.slice(editor.selectionStart, editor.selectionEnd);
    // Use fenced code block if the selection spans multiple lines
    if (selected.includes('\n')) {
      wrapSelection('```\n', '\n```');
    } else {
      wrapSelection('`', '`');
    }
  },
  heading() {
    prefixLines('## ');
  },
  bullet() {
    prefixLines('- ');
  },
  blockquote() {
    prefixLines('> ');
  },
};

// --- Event listeners ---

document.querySelector('.toolbar').addEventListener('mousedown', (e) => {
  // Prevent the editor from losing focus when clicking toolbar buttons
  e.preventDefault();
});

document.querySelector('.toolbar').addEventListener('click', (e) => {
  const btn = e.target.closest('.toolbar-btn');
  if (!btn) return;
  const action = btn.dataset.action;
  if (actions[action]) {
    actions[action]();
  }
});

// --- Open file ---

document.getElementById('open-file-btn').addEventListener('click', () => {
  document.getElementById('file-input').click();
});

document.getElementById('file-input').addEventListener('change', (e) => {
  const file = e.target.files[0];
  if (!file) return;

  const reader = new FileReader();
  reader.onload = (ev) => {
    editor.value = ev.target.result;
    lastSaved = '';   // mark dirty so autosave picks it up
    updatePreview();
    editor.focus();
  };
  reader.readAsText(file);

  // Reset so the same file can be re-opened if needed
  e.target.value = '';
});

// --- Autosave ---

const STORAGE_KEY = 'markdown-notes-content';
const autosaveIndicator = document.getElementById('autosave-indicator');
let autosaveTimer = null;
let hideTimer = null;

function save() {
  localStorage.setItem(STORAGE_KEY, editor.value);
  showIndicator();
}

function showIndicator() {
  clearTimeout(hideTimer);
  autosaveIndicator.textContent = 'Autosaved';
  autosaveIndicator.classList.add('visible');
  hideTimer = setTimeout(() => {
    autosaveIndicator.classList.remove('visible');
  }, 2000);
}

// Restore content on load
const saved = localStorage.getItem(STORAGE_KEY);
if (saved !== null) {
  editor.value = saved;
}
updatePreview();

// Save every 5 seconds if content has changed
let lastSaved = editor.value;
setInterval(() => {
  if (editor.value !== lastSaved) {
    lastSaved = editor.value;
    save();
  }
}, 5000);

// Keyboard shortcuts
editor.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey) {
    switch (e.key.toLowerCase()) {
      case 'b':
        e.preventDefault();
        actions.bold();
        break;
      case 'i':
        e.preventDefault();
        actions.italic();
        break;
    }
  }
});
