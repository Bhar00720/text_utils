/* Corelume Studio — Text Utils (CORELUME // 06)
   100% Client-Side Engine */

(() => {
  'use strict';

  const $ = (id) => document.getElementById(id);

  // =========================================================
  // 1. Studio Chrome: Theme, Micro-SFX, Toast, Modals, Tabs
  // =========================================================
  let audioCtx = null;
  let sfxEnabled = false;
  try {
    sfxEnabled = localStorage.getItem('corelume-sfx') === 'true';
  } catch (e) {
    sfxEnabled = false;
  }

  function triggerClickSynth(ctx, freq) {
    const now = ctx.currentTime;
    const master = ctx.createGain();
    master.gain.setValueAtTime(0.85, now);
    master.connect(ctx.destination);

    // Layer 1: Tactile mechanical body thock (pitch sweep)
    const bodyOsc = ctx.createOscillator();
    const bodyGain = ctx.createGain();
    bodyOsc.type = 'triangle';
    bodyOsc.frequency.setValueAtTime(freq * 1.35, now);
    bodyOsc.frequency.exponentialRampToValueAtTime(Math.max(110, freq * 0.45), now + 0.042);
    bodyGain.gain.setValueAtTime(0.001, now);
    bodyGain.gain.linearRampToValueAtTime(0.45, now + 0.002);
    bodyGain.gain.exponentialRampToValueAtTime(0.001, now + 0.048);
    bodyOsc.connect(bodyGain);
    bodyGain.connect(master);
    bodyOsc.start(now);
    bodyOsc.stop(now + 0.052);

    // Layer 2: Crisp high-frequency switch snap transient
    const snapOsc = ctx.createOscillator();
    const snapFilter = ctx.createBiquadFilter();
    const snapGain = ctx.createGain();
    snapOsc.type = 'square';
    snapOsc.frequency.setValueAtTime(freq * 3.0, now);
    snapOsc.frequency.exponentialRampToValueAtTime(freq * 1.4, now + 0.018);
    snapFilter.type = 'bandpass';
    snapFilter.frequency.setValueAtTime(2200, now);
    snapFilter.Q.setValueAtTime(1.2, now);
    snapGain.gain.setValueAtTime(0.001, now);
    snapGain.gain.linearRampToValueAtTime(0.28, now + 0.0015);
    snapGain.gain.exponentialRampToValueAtTime(0.001, now + 0.022);
    snapOsc.connect(snapFilter);
    snapFilter.connect(snapGain);
    snapGain.connect(master);
    snapOsc.start(now);
    snapOsc.stop(now + 0.025);
  }

  function playClick(freq = 540) {
    if (!sfxEnabled) return;
    try {
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return;
      if (!audioCtx) audioCtx = new Ctx();
      if (audioCtx.state === 'suspended') {
        audioCtx.resume().then(() => triggerClickSynth(audioCtx, freq)).catch(() => {});
      } else {
        triggerClickSynth(audioCtx, freq);
      }
    } catch (e) {
      // Ignore audio errors silently
    }
  }

  const toastEl = $('toast');
  let toastTimer = null;
  function showToast(msg) {
    if (!toastEl) return;
    toastEl.textContent = msg;
    toastEl.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => {
      toastEl.classList.remove('show');
    }, 2200);
  }

  function copyText(text, successMsg = 'Copied to clipboard!') {
    if (!text) {
      showToast('Nothing to copy.');
      return;
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(successMsg),
        () => fallbackCopy(text, successMsg)
      );
    } else {
      fallbackCopy(text, successMsg);
    }
  }

  function fallbackCopy(text, successMsg) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.position = 'fixed';
    ta.style.left = '-9999px';
    document.body.appendChild(ta);
    ta.select();
    try {
      document.execCommand('copy');
      showToast(successMsg);
    } catch (e) {
      showToast('Copy failed in this browser.');
    }
    document.body.removeChild(ta);
  }

  function downloadFile(filename, content, mimeType) {
    const blob = new Blob([content], { type: mimeType });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    setTimeout(() => URL.revokeObjectURL(url), 500);
    showToast(`Downloaded ${filename}`);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  // Theme Toggle
  const themeBtn = $('btn-theme-toggle');
  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    try {
      localStorage.setItem('corelume-theme', theme);
    } catch (e) {}
    if (themeBtn) {
      themeBtn.innerHTML =
        theme === 'dark'
          ? '<i class="fa-solid fa-sun"></i>'
          : '<i class="fa-solid fa-moon"></i>';
    }
  }
  applyTheme(document.documentElement.getAttribute('data-theme') || 'light');
  if (themeBtn) {
    themeBtn.addEventListener('click', () => {
      const next =
        document.documentElement.getAttribute('data-theme') === 'dark' ? 'light' : 'dark';
      applyTheme(next);
      playClick(600);
      showToast(next === 'dark' ? 'Studio Dark enabled' : 'Paper Light enabled');
    });
  }

  // SFX Toggle
  const sfxBtn = $('btn-sfx-toggle');
  function renderSfxBtn() {
    if (!sfxBtn) return;
    sfxBtn.classList.toggle('is-on', sfxEnabled);
    sfxBtn.innerHTML = sfxEnabled
      ? '<i class="fa-solid fa-volume-high"></i><span>SFX</span>'
      : '<i class="fa-solid fa-volume-xmark"></i><span>SFX</span>';
  }
  renderSfxBtn();
  if (sfxBtn) {
    sfxBtn.addEventListener('click', () => {
      sfxEnabled = !sfxEnabled;
      try {
        localStorage.setItem('corelume-sfx', String(sfxEnabled));
      } catch (e) {}
      renderSfxBtn();
      if (sfxEnabled) {
        playClick(600);
        setTimeout(() => playClick(840), 55);
      }
      showToast(sfxEnabled ? 'Tactile SFX enabled' : 'Tactile SFX muted');
    });
  }

  // Tactile click audio on studio buttons
  document.addEventListener('click', (e) => {
    const btn = e.target.closest('.btn-tactile, .workspace-tab, .seg-btn, .legal-tab-btn');
    if (btn && !btn.disabled) playClick(520);
  });

  // Modals (Data, Shortcuts, Legal)
  const dataModal = $('data-modal');
  const shortcutsModal = $('shortcuts-modal');
  const legalModal = $('legal-modal');

  function openBackdrop(el) {
    if (el) el.classList.add('is-open');
  }
  function closeBackdrop(el) {
    if (el) el.classList.remove('is-open');
  }
  function closeAllModals() {
    closeBackdrop(dataModal);
    closeBackdrop(shortcutsModal);
    closeBackdrop(legalModal);
  }

  [$('close-modal'), $('close-shortcuts-modal'), $('legal-modal-close')].forEach((btn) => {
    if (btn) btn.addEventListener('click', closeAllModals);
  });

  [dataModal, shortcutsModal, legalModal].forEach((backdrop) => {
    if (!backdrop) return;
    backdrop.addEventListener('click', (e) => {
      if (e.target === backdrop) closeBackdrop(backdrop);
    });
  });

  if ($('btn-shortcuts')) {
    $('btn-shortcuts').addEventListener('click', () => {
      playClick(580);
      openBackdrop(shortcutsModal);
    });
  }

  // Legal Tabs
  const legalTabs = ['about', 'privacy', 'terms', 'contact'];
  function showLegalTab(tabName) {
    legalTabs.forEach((t) => {
      const btn = $('tab-' + t);
      const content = $('content-' + t);
      if (btn && content) {
        const isActive = t === tabName;
        btn.classList.toggle('active', isActive);
        content.classList.toggle('active', isActive);
      }
    });
    openBackdrop(legalModal);
  }

  legalTabs.forEach((t) => {
    const btn = $('tab-' + t);
    if (btn) btn.addEventListener('click', () => showLegalTab(t));
  });

  document.querySelectorAll('.open-legal-modal').forEach((link) => {
    link.addEventListener('click', (e) => {
      e.preventDefault();
      showLegalTab(link.getAttribute('data-tab') || 'about');
    });
  });

  // Workspace Tab Switching
  const workspaceTabs = document.querySelectorAll('.workspace-tab');
  const workspacePanels = {
    workbench: $('ws-workbench'),
    diff: $('ws-diff'),
    markdown: $('ws-markdown'),
    converter: $('ws-converter')
  };
  let activeWorkspace = 'workbench';

  function switchWorkspace(name) {
    if (!workspacePanels[name]) return;
    activeWorkspace = name;
    workspaceTabs.forEach((tab) => {
      const isMatch = tab.getAttribute('data-workspace') === name;
      tab.classList.toggle('active', isMatch);
      tab.setAttribute('aria-selected', String(isMatch));
    });
    Object.entries(workspacePanels).forEach(([key, panel]) => {
      if (panel) panel.classList.toggle('active', key === name);
    });
    if (name === 'diff' && typeof syncDiffRailThumb === 'function') {
      requestAnimationFrame(syncDiffRailThumb);
    }
  }

  workspaceTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      switchWorkspace(tab.getAttribute('data-workspace'));
    });
  });

  // =========================================================
  // 2. Workbench: Undo/Redo Stack, Transforms, Find & Extract
  // =========================================================
  const textInput = $('text-input');
  const undoBtn = $('btn-undo');
  const redoBtn = $('btn-redo');
  const charDeltaBadge = $('char-delta-badge');

  const MAX_HISTORY = 50;
  let history = [''];
  let historyIndex = 0;
  let typingSnapshotTimer = null;

  function updateUndoRedoButtons() {
    if (undoBtn) undoBtn.disabled = historyIndex <= 0;
    if (redoBtn) redoBtn.disabled = historyIndex >= history.length - 1;
  }

  function updateDeltaBadge(delta) {
    if (!charDeltaBadge) return;
    charDeltaBadge.classList.remove('is-positive', 'is-negative');
    if (delta > 0) {
      charDeltaBadge.textContent = `+${delta} chars`;
      charDeltaBadge.classList.add('is-positive');
    } else if (delta < 0) {
      charDeltaBadge.textContent = `${delta} chars`;
      charDeltaBadge.classList.add('is-negative');
    } else {
      charDeltaBadge.textContent = '0 chars';
    }
  }

  function pushHistory(newVal) {
    if (history[historyIndex] === newVal) return;
    history = history.slice(0, historyIndex + 1);
    history.push(newVal);
    if (history.length > MAX_HISTORY) {
      history.shift();
    } else {
      historyIndex++;
    }
    historyIndex = history.length - 1;
    updateUndoRedoButtons();
  }

  function performUndo() {
    if (historyIndex <= 0) return;
    const prev = textInput.value;
    historyIndex--;
    const next = history[historyIndex];
    textInput.value = next;
    updateDeltaBadge(next.length - prev.length);
    updateUndoRedoButtons();
    refreshWorkbench();
    showToast('Undid last change');
  }

  function performRedo() {
    if (historyIndex >= history.length - 1) return;
    const prev = textInput.value;
    historyIndex++;
    const next = history[historyIndex];
    textInput.value = next;
    updateDeltaBadge(next.length - prev.length);
    updateUndoRedoButtons();
    refreshWorkbench();
    showToast('Redid change');
  }

  function applyTransform(transformFn, label) {
    const before = textInput.value;
    if (history[historyIndex] !== before) {
      pushHistory(before);
    }
    const after = transformFn(before);
    if (after === before) {
      updateDeltaBadge(0);
      showToast(label ? `${label}: no changes` : 'No changes');
      return;
    }
    textInput.value = after;
    pushHistory(after);
    updateDeltaBadge(after.length - before.length);
    refreshWorkbench();
    if (label) showToast(label);
  }

  if (undoBtn) undoBtn.addEventListener('click', performUndo);
  if (redoBtn) redoBtn.addEventListener('click', performRedo);

  textInput.addEventListener('input', () => {
    refreshWorkbench();
    clearTimeout(typingSnapshotTimer);
    typingSnapshotTimer = setTimeout(() => {
      const current = textInput.value;
      const prev = history[historyIndex] || '';
      if (current !== prev) {
        updateDeltaBadge(current.length - prev.length);
        pushHistory(current);
      }
    }, 400);
  });

  // Case Conversions
  const SMALL_WORDS = new Set([
    'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'if', 'in',
    'nor', 'of', 'on', 'or', 'so', 'the', 'to', 'up', 'yet'
  ]);

  function splitWordsForIdentifier(line) {
    return line
      .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
      .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
      .replace(/[^a-zA-Z0-9]+/g, ' ')
      .trim()
      .split(/\s+/)
      .filter(Boolean);
  }

  function mapLines(text, fn) {
    return text.split('\n').map(fn).join('\n');
  }

  $('btn-uppercase').addEventListener('click', () =>
    applyTransform((t) => t.toUpperCase(), 'Converted to UPPERCASE')
  );

  $('btn-lowercase').addEventListener('click', () =>
    applyTransform((t) => t.toLowerCase(), 'Converted to lowercase')
  );

  $('btn-titlecase').addEventListener('click', () =>
    applyTransform((t) => {
      return mapLines(t, (line) => {
        const tokens = line.toLowerCase().split(/(\s+)/);
        let wordIdx = 0;
        const wordCount = tokens.filter((tk) => tk.trim().length > 0).length;
        return tokens
          .map((tk) => {
            if (!tk.trim()) return tk;
            const isEdge = wordIdx === 0 || wordIdx === wordCount - 1;
            wordIdx++;
            if (!isEdge && SMALL_WORDS.has(tk)) return tk;
            return tk.charAt(0).toUpperCase() + tk.slice(1);
          })
          .join('');
      });
    }, 'Converted to Title Case')
  );

  $('btn-sentencecase').addEventListener('click', () =>
    applyTransform((t) => {
      return t
        .toLowerCase()
        .replace(/(^\s*[a-z]|[.!?]\s+[a-z]|\n\s*[a-z])/g, (m) => m.toUpperCase());
    }, 'Converted to Sentence case')
  );

  $('btn-camelcase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) => {
          const words = splitWordsForIdentifier(line);
          return words
            .map((w, i) => {
              const lower = w.toLowerCase();
              return i === 0 ? lower : lower.charAt(0).toUpperCase() + lower.slice(1);
            })
            .join('');
        }),
      'Converted to camelCase'
    )
  );

  $('btn-pascalcase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) => {
          const words = splitWordsForIdentifier(line);
          return words
            .map((w) => w.charAt(0).toUpperCase() + w.slice(1).toLowerCase())
            .join('');
        }),
      'Converted to PascalCase'
    )
  );

  $('btn-snakecase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) =>
          splitWordsForIdentifier(line)
            .map((w) => w.toLowerCase())
            .join('_')
        ),
      'Converted to snake_case'
    )
  );

  $('btn-kebabcase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) =>
          splitWordsForIdentifier(line)
            .map((w) => w.toLowerCase())
            .join('-')
        ),
      'Converted to kebab-case'
    )
  );

  $('btn-constantcase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) =>
          splitWordsForIdentifier(line)
            .map((w) => w.toUpperCase())
            .join('_')
        ),
      'Converted to CONSTANT_CASE'
    )
  );

  $('btn-slug').addEventListener('click', () =>
    applyTransform(
      (t) =>
        mapLines(t, (line) =>
          line
            .normalize('NFKD')
            .replace(/[\u0300-\u036f]/g, '')
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '')
        ),
      'Converted to URL slug'
    )
  );

  $('btn-inversecase').addEventListener('click', () =>
    applyTransform(
      (t) =>
        Array.from(t)
          .map((ch) => (ch === ch.toUpperCase() ? ch.toLowerCase() : ch.toUpperCase()))
          .join(''),
      'Converted to iNvErSe case'
    )
  );

  // Line & List Engine
  $('btn-sort-lines').addEventListener('click', () =>
    applyTransform(
      (t) => t.split('\n').sort((a, b) => a.localeCompare(b)).join('\n'),
      'Sorted lines A→Z'
    )
  );

  $('btn-sort-za').addEventListener('click', () =>
    applyTransform(
      (t) => t.split('\n').sort((a, b) => b.localeCompare(a)).join('\n'),
      'Sorted lines Z→A'
    )
  );

  $('btn-sort-length').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .split('\n')
          .sort((a, b) => a.length - b.length || a.localeCompare(b))
          .join('\n'),
      'Sorted lines by length'
    )
  );

  $('btn-sort-numeric').addEventListener('click', () =>
    applyTransform((t) => {
      const extractNum = (s) => {
        const m = s.match(/-?\d+(\.\d+)?/);
        return m ? parseFloat(m[0]) : Infinity;
      };
      return t
        .split('\n')
        .sort((a, b) => extractNum(a) - extractNum(b) || a.localeCompare(b))
        .join('\n');
    }, 'Sorted lines numerically')
  );

  $('btn-shuffle-lines').addEventListener('click', () =>
    applyTransform((t) => {
      const arr = t.split('\n');
      for (let i = arr.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [arr[i], arr[j]] = [arr[j], arr[i]];
      }
      return arr.join('\n');
    }, 'Shuffled lines')
  );

  $('btn-reverse-lines').addEventListener('click', () =>
    applyTransform((t) => t.split('\n').reverse().join('\n'), 'Reversed line order')
  );

  $('btn-remove-duplicates').addEventListener('click', () =>
    applyTransform((t) => [...new Set(t.split('\n'))].join('\n'), 'Removed duplicate lines')
  );

  $('btn-remove-empty-lines').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .split('\n')
          .filter((l) => l.trim().length > 0)
          .join('\n'),
      'Removed empty lines'
    )
  );

  $('btn-trim-lines').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .split('\n')
          .map((l) => l.trim())
          .join('\n'),
      'Trimmed leading/trailing spaces per line'
    )
  );

  $('btn-rem-spaces').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .split('\n')
          .map((l) => l.replace(/[ \t]+/g, ' ').trim())
          .join('\n'),
      'Collapsed extra spaces'
    )
  );

  $('btn-rem-lines').addEventListener('click', () =>
    applyTransform((t) => t.replace(/(\r\n|\n|\r)+/g, ' ').trim(), 'Joined into single line')
  );

  $('btn-strip-html').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .replace(/<!--[\s\S]*?-->/g, '')
          .replace(/<script\b[^>]*>[\s\S]*?<\/script>/gi, '')
          .replace(/<style\b[^>]*>[\s\S]*?<\/style>/gi, '')
          .replace(/<\/?[a-zA-Z][^>]*>/g, ''),
      'Stripped HTML tags'
    )
  );

  // Prefix / Suffix & Auto-Number
  $('btn-apply-affix').addEventListener('click', () => {
    const prefix = $('prefix-input').value || '';
    const suffix = $('suffix-input').value || '';
    if (!prefix && !suffix) {
      showToast('Enter a prefix or suffix first.');
      return;
    }
    applyTransform(
      (t) =>
        t
          .split('\n')
          .map((l) => `${prefix}${l}${suffix}`)
          .join('\n'),
      'Applied prefix/suffix'
    );
  });

  $('btn-number-lines').addEventListener('click', () =>
    applyTransform(
      (t) =>
        t
          .split('\n')
          .map((l, idx) => `${idx + 1}. ${l}`)
          .join('\n'),
      'Auto-numbered lines'
    )
  );

  // Filter Lines
  function filterLines(keep) {
    const query = $('filter-input').value;
    if (!query) {
      showToast('Enter a filter query first.');
      return;
    }
    const caseSens = $('filter-case').checked;
    const needle = caseSens ? query : query.toLowerCase();
    applyTransform((t) => {
      return t
        .split('\n')
        .filter((line) => {
          const hay = caseSens ? line : line.toLowerCase();
          const matches = hay.includes(needle);
          return keep ? matches : !matches;
        })
        .join('\n');
    }, keep ? 'Kept matching lines' : 'Removed matching lines');
  }

  $('btn-filter-keep').addEventListener('click', () => filterLines(true));
  $('btn-filter-remove').addEventListener('click', () => filterLines(false));

  // Find & Replace with Live Match Count
  const findInput = $('find-input');
  const replaceInput = $('replace-input');
  const useRegexCheck = $('use-regex');
  const findCaseCheck = $('find-case-sensitive');
  const findMatchBadge = $('find-match-count');

  function buildFindRegex() {
    const pattern = findInput.value;
    if (!pattern) return { regex: null, error: null };
    const flags = findCaseCheck.checked ? 'g' : 'gi';
    try {
      if (useRegexCheck.checked) {
        return { regex: new RegExp(pattern, flags), error: null };
      }
      const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
      return { regex: new RegExp(escaped, flags), error: null };
    } catch (e) {
      return { regex: null, error: 'Invalid Regex' };
    }
  }

  function updateFindMatchCount() {
    if (!findMatchBadge) return;
    findMatchBadge.classList.remove('is-positive', 'is-negative');
    const { regex, error } = buildFindRegex();
    if (error) {
      findMatchBadge.textContent = error;
      findMatchBadge.classList.add('is-negative');
      return;
    }
    if (!regex) {
      findMatchBadge.textContent = '0 matches';
      return;
    }
    const text = textInput.value;
    let count = 0;
    let m;
    while ((m = regex.exec(text)) !== null) {
      count++;
      if (m[0].length === 0) {
        regex.lastIndex++;
      }
      if (count > 100000) break;
    }
    findMatchBadge.textContent = `${count} ${count === 1 ? 'match' : 'matches'}`;
    if (count > 0) findMatchBadge.classList.add('is-positive');
  }

  [findInput, useRegexCheck, findCaseCheck].forEach((el) => {
    if (el) el.addEventListener('input', updateFindMatchCount);
    if (el) el.addEventListener('change', updateFindMatchCount);
  });

  $('btn-replace').addEventListener('click', () => {
    const { regex, error } = buildFindRegex();
    if (error) {
      showToast('Invalid Regular Expression');
      return;
    }
    if (!regex) {
      showToast('Enter a Find pattern first.');
      return;
    }
    const replacement = replaceInput.value;
    applyTransform((t) => t.replace(regex, replacement), 'Replaced matches');
  });

  // Smart Regex Extractors
  const modalTitle = $('modal-title');
  const modalContent = $('modal-content');
  let lastExtractedItems = [];

  function runExtractor(label, regex) {
    const text = textInput.value;
    const matches = text.match(regex) || [];
    const unique = [...new Set(matches.map((m) => m.trim()))].filter(Boolean);
    if (unique.length === 0) {
      showToast(`No ${label.toLowerCase()} found.`);
      return;
    }
    lastExtractedItems = unique;
    modalTitle.textContent = `Extracted ${label} (${unique.length})`;
    modalContent.value = unique.join('\n');
    openBackdrop(dataModal);
  }

  $('btn-extract-emails').addEventListener('click', () =>
    runExtractor('Emails', /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g)
  );
  $('btn-extract-urls').addEventListener('click', () =>
    runExtractor('URLs', /https?:\/\/[^\s<>"'`)\]}]+/gi)
  );
  $('btn-extract-hashtags').addEventListener('click', () =>
    runExtractor('Hashtags', /#[a-zA-Z0-9_]+/g)
  );
  $('btn-extract-numbers').addEventListener('click', () =>
    runExtractor('Numbers', /-?\d+(?:,\d{3})*(?:\.\d+)?/g)
  );
  $('btn-extract-ipv4').addEventListener('click', () =>
    runExtractor(
      'IPv4 Addresses',
      /\b(?:(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\.){3}(?:25[0-5]|2[0-4]\d|1\d\d|[1-9]?\d)\b/g
    )
  );
  $('btn-extract-phones').addEventListener('click', () =>
    runExtractor(
      'Phone Numbers',
      /(?:\+?\d{1,3}[\s.-]?)?(?:\(\d{2,4}\)|\d{2,4})[\s.-]?\d{3,4}[\s.-]?\d{3,4}\b/g
    )
  );

  $('btn-copy-modal').addEventListener('click', () =>
    copyText(lastExtractedItems.join('\n'), 'Copied newline-separated list!')
  );
  $('btn-copy-modal-csv').addEventListener('click', () =>
    copyText(lastExtractedItems.join(', '), 'Copied comma-separated list!')
  );

  // Proofread by Ear (Web Speech API)
  const speakBtn = $('btn-speak');
  let isSpeaking = false;

  function resetSpeakBtn() {
    isSpeaking = false;
    if (speakBtn) {
      speakBtn.innerHTML = '<i class="fa-solid fa-volume-high"></i> Read Aloud';
      speakBtn.classList.remove('btn-accent');
    }
  }

  if (speakBtn) {
    speakBtn.addEventListener('click', () => {
      if (!('speechSynthesis' in window) || typeof SpeechSynthesisUtterance === 'undefined') {
        showToast('Speech synthesis is not supported in this browser.');
        return;
      }
      if (isSpeaking || window.speechSynthesis.speaking) {
        window.speechSynthesis.cancel();
        resetSpeakBtn();
        showToast('Speech stopped');
        return;
      }
      const text = textInput.value.trim();
      if (!text) {
        showToast('Enter text to read aloud.');
        return;
      }
      try {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 1.0;
        utterance.onend = resetSpeakBtn;
        utterance.onerror = resetSpeakBtn;
        isSpeaking = true;
        speakBtn.innerHTML = '<i class="fa-solid fa-stop"></i> Stop';
        speakBtn.classList.add('btn-accent');
        window.speechSynthesis.speak(utterance);
      } catch (e) {
        resetSpeakBtn();
        showToast('Could not start speech synthesis.');
      }
    });
  }

  // Quick Load Sample / Copy / Download / Clear
  const SAMPLE_WORKBENCH_TEXT = `Corelume Studio Editorial Workbench makes writing, cleaning, and analyzing text effortless!
Whether you are preparing an SEO meta description, auditing server logs from 192.168.1.42 and 10.0.0.15, or cleaning mailing lists like team@corelumetech.in and docs@example.org, everything runs locally.

Visit https://text-tools.corelumetech.in/ for fast formatting, #WritingTips, #Productivity, and instant readability scoring.
Call support at +1 (415) 555-0192 or review 42 benchmark metrics across 3.5 seconds.`;

  $('btn-sample').addEventListener('click', () =>
    applyTransform(() => SAMPLE_WORKBENCH_TEXT, 'Loaded sample editorial text')
  );

  $('btn-copy').addEventListener('click', () =>
    copyText(textInput.value, 'Copied editor text!')
  );

  $('btn-download-txt').addEventListener('click', () => {
    if (!textInput.value) {
      showToast('Editor is empty.');
      return;
    }
    downloadFile('corelume-text.txt', textInput.value, 'text/plain;charset=utf-8');
  });

  $('btn-clear').addEventListener('click', () => {
    if ('speechSynthesis' in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.cancel();
      resetSpeakBtn();
    }
    applyTransform(() => '', 'Cleared editor');
  });

  // =========================================================
  // 3. Deep Editorial Analytics Sidebar
  // =========================================================
  const STOP_WORDS = new Set([
    'a', 'an', 'and', 'are', 'as', 'at', 'be', 'been', 'but', 'by', 'for', 'from',
    'had', 'has', 'have', 'he', 'her', 'his', 'how', 'i', 'if', 'in', 'into', 'is',
    'it', 'its', 'just', 'more', 'my', 'no', 'not', 'of', 'on', 'or', 'our', 'out',
    'she', 'so', 'some', 'such', 'than', 'that', 'the', 'their', 'them', 'then',
    'there', 'these', 'they', 'this', 'to', 'up', 'was', 'we', 'were', 'what',
    'when', 'which', 'who', 'will', 'with', 'you', 'your'
  ]);

  let currentNgram = 1;
  const ngramButtons = [$('ngram-1'), $('ngram-2'), $('ngram-3')];
  const hideStopwordsCheck = $('hide-stopwords');

  ngramButtons.forEach((btn) => {
    if (!btn) return;
    btn.addEventListener('click', () => {
      currentNgram = parseInt(btn.getAttribute('data-ngram'), 10) || 1;
      ngramButtons.forEach((b) => b.classList.toggle('active', b === btn));
      updateAnalytics();
    });
  });

  if (hideStopwordsCheck) {
    hideStopwordsCheck.addEventListener('change', updateAnalytics);
  }

  function countSyllables(word) {
    const clean = word.toLowerCase().replace(/[^a-z]/g, '');
    if (!clean) return 0;
    if (clean.length <= 3) return 1;
    let w = clean.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
    w = w.replace(/^y/, '');
    const groups = w.match(/[aeiouy]{1,2}/g);
    return groups ? Math.max(1, groups.length) : 1;
  }

  function formatDuration(wordCount, wpm) {
    if (wordCount === 0) return '0 sec';
    const totalSec = Math.max(1, Math.round((wordCount / wpm) * 60));
    if (totalSec < 60) return `${totalSec} sec`;
    const mins = Math.floor(totalSec / 60);
    const secs = totalSec % 60;
    return secs === 0 ? `~${mins} min` : `${mins}m ${secs}s`;
  }

  function updateMeter(valId, barId, len, limit) {
    const valEl = $(valId);
    const barEl = $(barId);
    if (!valEl || !barEl) return;
    valEl.textContent = `${len} / ${limit}`;
    const pct = Math.min(100, (len / limit) * 100);
    barEl.style.width = `${pct}%`;
    barEl.classList.remove('is-good', 'is-warn', 'is-bad');
    if (len === 0) return;
    if (len > limit) {
      barEl.classList.add('is-bad');
    } else if (pct >= 85) {
      barEl.classList.add('is-warn');
    } else {
      barEl.classList.add('is-good');
    }
  }

  function updateAnalytics() {
    const text = textInput.value;
    const trimmed = text.trim();
    const words = trimmed ? trimmed.split(/\s+/).filter(Boolean) : [];
    const wordCount = words.length;
    const charCount = text.length;
    const charNoSpaces = text.replace(/\s/g, '').length;
    const sentences = trimmed
      ? text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length
      : 0;
    const paragraphs = trimmed
      ? text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length
      : 0;
    const lines = text.length === 0 ? 0 : text.split('\n').length;

    $('word-count').textContent = wordCount.toLocaleString();
    $('char-count').textContent = charCount.toLocaleString();
    $('char-no-spaces').textContent = charNoSpaces.toLocaleString();
    $('sentence-count').textContent = sentences.toLocaleString();
    $('paragraph-count').textContent = paragraphs.toLocaleString();
    $('line-count').textContent = lines.toLocaleString();
    $('read-time').textContent = formatDuration(wordCount, 200);
    $('speak-time').textContent = formatDuration(wordCount, 130);

    // Flesch-Kincaid Readability
    const fkScoreEl = $('fk-score');
    const fkGradeEl = $('fk-grade');
    const fkLabelEl = $('fk-label');
    const fkBarEl = $('fk-bar');

    if (wordCount === 0) {
      fkScoreEl.textContent = '--';
      fkGradeEl.textContent = 'Grade --';
      fkLabelEl.textContent = 'Enter text to analyze';
      fkBarEl.style.width = '0%';
      fkBarEl.classList.remove('is-good', 'is-warn', 'is-bad');
    } else {
      const effectiveSentences = Math.max(1, sentences);
      let totalSyllables = 0;
      for (let i = 0; i < words.length; i++) {
        totalSyllables += countSyllables(words[i]);
      }
      const avgWordsPerSent = wordCount / effectiveSentences;
      const avgSyllablesPerWord = totalSyllables / wordCount;
      const rawEase = 206.835 - 1.015 * avgWordsPerSent - 84.6 * avgSyllablesPerWord;
      const ease = Math.max(0, Math.min(100, rawEase));
      const rawGrade = 0.39 * avgWordsPerSent + 11.8 * avgSyllablesPerWord - 15.59;
      const grade = Math.max(0, Math.min(18, rawGrade));

      fkScoreEl.textContent = ease.toFixed(1);
      fkGradeEl.textContent = `Grade ${grade.toFixed(1)}`;
      fkBarEl.style.width = `${ease}%`;
      fkBarEl.classList.remove('is-good', 'is-warn', 'is-bad');

      let desc = 'Very Confusing';
      if (ease >= 90) desc = 'Very Easy (5th Grade)';
      else if (ease >= 80) desc = 'Easy (6th Grade)';
      else if (ease >= 70) desc = 'Fairly Easy (7th Grade)';
      else if (ease >= 60) desc = 'Standard (8th–9th Grade)';
      else if (ease >= 50) desc = 'Fairly Difficult';
      else if (ease >= 30) desc = 'Difficult (College)';

      fkLabelEl.textContent = desc;
      if (ease >= 60) fkBarEl.classList.add('is-good');
      else if (ease >= 35) fkBarEl.classList.add('is-warn');
      else fkBarEl.classList.add('is-bad');
    }

    // Social & SEO Meters
    updateMeter('meter-seo-title-val', 'meter-seo-title-bar', charCount, 60);
    updateMeter('meter-meta-desc-val', 'meter-meta-desc-bar', charCount, 160);
    updateMeter('meter-x-val', 'meter-x-bar', charCount, 280);
    updateMeter('meter-linkedin-val', 'meter-linkedin-bar', charCount, 3000);

    // N-Gram Keyword Density
    const densityListEl = $('keyword-density-list');
    if (wordCount === 0) {
      densityListEl.innerHTML =
        '<li class="density-empty">Start typing to inspect top keyword frequencies.</li>';
      return;
    }

    const hideStops = hideStopwordsCheck ? hideStopwordsCheck.checked : true;
    const tokens = words
      .map((w) => w.toLowerCase().replace(/^[^a-z0-9]+|[^a-z0-9]+$/g, ''))
      .filter((w) => w.length > 0 && (!hideStops || !STOP_WORDS.has(w)));

    const counts = new Map();
    let totalNgrams = 0;

    if (tokens.length >= currentNgram) {
      for (let i = 0; i <= tokens.length - currentNgram; i++) {
        const gram = tokens.slice(i, i + currentNgram).join(' ');
        counts.set(gram, (counts.get(gram) || 0) + 1);
        totalNgrams++;
      }
    }

    const top = [...counts.entries()]
      .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
      .slice(0, 6);

    if (top.length === 0) {
      densityListEl.innerHTML = `<li class="density-empty">Need at least ${currentNgram} qualifying word${currentNgram > 1 ? 's' : ''}.</li>`;
      return;
    }

    densityListEl.innerHTML = top
      .map(([phrase, count]) => {
        const pct = ((count / totalNgrams) * 100).toFixed(1);
        return `<li class="density-item"><span class="density-term">${escapeHtml(phrase)}</span><span class="density-stat">${count}&times; (${pct}%)</span></li>`;
      })
      .join('');
  }

  function refreshWorkbench() {
    updateAnalytics();
    updateFindMatchCount();
  }

  // =========================================================
  // 4. Workspace 2: Side-by-Side LCS Diff Checker
  // =========================================================
  const diffOriginal = $('diff-original');
  const diffModified = $('diff-modified');
  const diffOutput = $('diff-output');
  const diffSimBadge = $('diff-similarity');
  const diffAddedBadge = $('diff-added-count');
  const diffRemovedBadge = $('diff-removed-count');
  const diffChangePos = $('diff-change-pos');
  const btnDiffPrev = $('btn-diff-prev');
  const btnDiffNext = $('btn-diff-next');
  const diffSideRail = $('diff-side-rail');
  const diffRailMarkers = $('diff-rail-markers');
  const diffRailThumb = $('diff-rail-thumb');

  let diffHunks = [];
  let activeHunkIdx = -1;

  function syncDiffRailThumb() {
    if (!diffOutput || !diffSideRail || !diffRailThumb) return;
    const scrollH = diffOutput.scrollHeight;
    const clientH = diffOutput.clientHeight;
    const railH = diffSideRail.clientHeight;
    if (railH <= 0 || scrollH <= 0) return;

    if (scrollH <= clientH + 1) {
      diffRailThumb.style.top = '0px';
      diffRailThumb.style.height = railH + 'px';
      diffSideRail.setAttribute('aria-valuenow', '0');
      return;
    }

    const thumbH = Math.max(22, Math.round((clientH / scrollH) * railH));
    const maxScroll = scrollH - clientH;
    const maxTop = Math.max(0, railH - thumbH);
    const ratio = Math.min(1, Math.max(0, diffOutput.scrollTop / maxScroll));
    diffRailThumb.style.height = thumbH + 'px';
    diffRailThumb.style.top = Math.round(ratio * maxTop) + 'px';
    diffSideRail.setAttribute('aria-valuenow', String(Math.round(ratio * 100)));
  }

  function updateDiffNavUI() {
    const total = diffHunks.length;
    if (diffChangePos) {
      if (total === 0) {
        diffChangePos.textContent = '0 changes';
      } else if (activeHunkIdx >= 0 && activeHunkIdx < total) {
        diffChangePos.textContent = `Change ${activeHunkIdx + 1} / ${total}`;
      } else {
        diffChangePos.textContent = `${total} change${total === 1 ? '' : 's'}`;
      }
    }
    if (btnDiffPrev) btnDiffPrev.disabled = total === 0;
    if (btnDiffNext) btnDiffNext.disabled = total === 0;
  }

  function renderDiffRailMarkers(totalRows) {
    if (!diffRailMarkers) return;
    if (!totalRows || diffHunks.length === 0) {
      diffRailMarkers.innerHTML = '';
      return;
    }
    diffRailMarkers.innerHTML = diffHunks
      .map((h) => {
        const topPct = (h.startRowIdx / totalRows) * 100;
        const heightPct = Math.max(2.5, ((h.endRowIdx - h.startRowIdx + 1) / totalRows) * 100);
        const cls = h.type === 'add' ? 'is-add' : h.type === 'del' ? 'is-del' : 'is-mod';
        const activeCls = h.index === activeHunkIdx ? ' is-active' : '';
        return `<div class="diff-marker ${cls}${activeCls}" data-hunk="${h.index}" style="top:${topPct.toFixed(2)}%;height:${heightPct.toFixed(2)}%;" title="Change ${h.index + 1} (${h.type}) — click to jump"></div>`;
      })
      .join('');
  }

  function goToHunk(idx, shouldPlaySound = true) {
    const total = diffHunks.length;
    if (total === 0) {
      showToast('No changes to navigate');
      return;
    }
    const wrapped = ((idx % total) + total) % total;
    const prevIdx = activeHunkIdx;
    activeHunkIdx = wrapped;

    diffOutput.querySelectorAll('.diff-row.is-active-hunk').forEach((r) => r.classList.remove('is-active-hunk'));
    const targetRows = diffOutput.querySelectorAll(`.diff-row[data-hunk="${wrapped}"]`);
    targetRows.forEach((r) => r.classList.add('is-active-hunk'));

    if (diffRailMarkers) {
      diffRailMarkers.querySelectorAll('.diff-marker.is-active').forEach((m) => m.classList.remove('is-active'));
      const activeMarker = diffRailMarkers.querySelector(`.diff-marker[data-hunk="${wrapped}"]`);
      if (activeMarker) activeMarker.classList.add('is-active');
    }

    if (targetRows.length > 0) {
      const firstRow = targetRows[0];
      const outRect = diffOutput.getBoundingClientRect();
      const rowRect = firstRow.getBoundingClientRect();
      const relTop = rowRect.top - outRect.top + diffOutput.scrollTop;
      const targetTop = relTop - diffOutput.clientHeight / 2 + firstRow.offsetHeight / 2;
      diffOutput.scrollTo({ top: Math.max(0, targetTop), behavior: 'smooth' });
    }

    updateDiffNavUI();
    if (shouldPlaySound) {
      playClick(prevIdx > wrapped && !(prevIdx === total - 1 && wrapped === 0) ? 480 : 640);
    }
  }

  function stepDiffHunk(delta) {
    if (diffHunks.length === 0) {
      showToast('No changes to navigate');
      return;
    }
    if (activeHunkIdx === -1) {
      goToHunk(delta > 0 ? 0 : diffHunks.length - 1, true);
    } else {
      goToHunk(activeHunkIdx + delta, true);
    }
  }

  function computeLCS(a, b) {
    const m = a.length;
    const n = b.length;
    // Cap O(M*N) table if huge (> 1200 x 1200) for responsiveness
    if (m * n > 1440000) {
      const ops = [];
      let i = 0;
      let j = 0;
      while (i < m || j < n) {
        if (i < m && j < n && a[i] === b[j]) {
          ops.push({ type: 'eq', aIdx: i++, bIdx: j++, val: a[i - 1] });
        } else {
          if (i < m) ops.push({ type: 'del', aIdx: i++, bIdx: null, val: a[i - 1] });
          if (j < n) ops.push({ type: 'add', aIdx: null, bIdx: j++, val: b[j - 1] });
        }
      }
      return ops;
    }

    const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
    for (let i = m - 1; i >= 0; i--) {
      for (let j = n - 1; j >= 0; j--) {
        if (a[i] === b[j]) {
          dp[i][j] = dp[i + 1][j + 1] + 1;
        } else {
          dp[i][j] = dp[i + 1][j] >= dp[i][j + 1] ? dp[i + 1][j] : dp[i][j + 1];
        }
      }
    }

    const ops = [];
    let i = 0;
    let j = 0;
    while (i < m && j < n) {
      if (a[i] === b[j]) {
        ops.push({ type: 'eq', aIdx: i, bIdx: j, val: a[i] });
        i++;
        j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push({ type: 'del', aIdx: i, bIdx: null, val: a[i] });
        i++;
      } else {
        ops.push({ type: 'add', aIdx: null, bIdx: j, val: b[j] });
        j++;
      }
    }
    while (i < m) {
      ops.push({ type: 'del', aIdx: i, bIdx: null, val: a[i] });
      i++;
    }
    while (j < n) {
      ops.push({ type: 'add', aIdx: null, bIdx: j, val: b[j] });
      j++;
    }
    return ops;
  }

  function wordLevelHighlight(oldLine, newLine) {
    const oldTokens = oldLine.split(/(\s+)/);
    const newTokens = newLine.split(/(\s+)/);
    if (oldTokens.length * newTokens.length > 40000) {
      return {
        oldHtml: `<del>${escapeHtml(oldLine)}</del>`,
        newHtml: `<ins>${escapeHtml(newLine)}</ins>`
      };
    }
    const ops = computeLCS(oldTokens, newTokens);
    let oldHtml = '';
    let newHtml = '';
    ops.forEach((op) => {
      const safe = escapeHtml(op.val);
      if (op.type === 'eq') {
        oldHtml += safe;
        newHtml += safe;
      } else if (op.type === 'del') {
        oldHtml += `<del>${safe}</del>`;
      } else if (op.type === 'add') {
        newHtml += `<ins>${safe}</ins>`;
      }
    });
    return { oldHtml, newHtml };
  }

  function renderDiff() {
    const origText = diffOriginal.value;
    const modText = diffModified.value;

    diffHunks = [];
    activeHunkIdx = -1;

    if (!origText && !modText) {
      diffOutput.innerHTML =
        '<div style="padding: 16px; color: var(--ink-subtle);">Enter text in both panes to inspect line and word-level differences.</div>';
      diffSimBadge.textContent = 'Similarity: 100%';
      diffAddedBadge.textContent = '+0 added';
      diffRemovedBadge.textContent = '-0 removed';
      renderDiffRailMarkers(0);
      updateDiffNavUI();
      requestAnimationFrame(syncDiffRailThumb);
      return;
    }

    const linesA = origText.split('\n');
    const linesB = modText.split('\n');
    const ops = computeLCS(linesA, linesB);

    let added = 0;
    let removed = 0;
    let unchanged = 0;

    // Pair adjacent del + add blocks into change hunks for word-level highlighting + side slider markers
    const rowsHtml = [];
    for (let idx = 0; idx < ops.length; idx++) {
      const op = ops[idx];
      if (op.type === 'eq') {
        unchanged++;
        rowsHtml.push(
          `<div class="diff-row"><span class="diff-ln">${op.aIdx + 1}</span><span class="diff-ln">${op.bIdx + 1}</span><span class="diff-sign"> </span><span class="diff-code">${escapeHtml(op.val)}</span></div>`
        );
      } else {
        const dels = [];
        const adds = [];
        while (idx < ops.length && ops[idx].type === 'del') dels.push(ops[idx++]);
        while (idx < ops.length && ops[idx].type === 'add') adds.push(ops[idx++]);
        idx--; // step back for outer loop

        const hunkIdx = diffHunks.length;
        const startRowIdx = rowsHtml.length;
        const hunkType = dels.length > 0 && adds.length > 0 ? 'mod' : adds.length > 0 ? 'add' : 'del';

        const pairCount = Math.min(dels.length, adds.length);
        const pairedHighlights = [];
        for (let p = 0; p < pairCount; p++) {
          pairedHighlights.push(wordLevelHighlight(dels[p].val, adds[p].val));
        }

        dels.forEach((d, p) => {
          removed++;
          const code =
            p < pairCount ? pairedHighlights[p].oldHtml : escapeHtml(d.val);
          rowsHtml.push(
            `<div class="diff-row is-del" data-hunk="${hunkIdx}"><span class="diff-ln">${d.aIdx + 1}</span><span class="diff-ln"></span><span class="diff-sign">-</span><span class="diff-code">${code}</span></div>`
          );
        });
        adds.forEach((a, p) => {
          added++;
          const code =
            p < pairCount ? pairedHighlights[p].newHtml : escapeHtml(a.val);
          rowsHtml.push(
            `<div class="diff-row is-add" data-hunk="${hunkIdx}"><span class="diff-ln"></span><span class="diff-ln">${a.bIdx + 1}</span><span class="diff-sign">+</span><span class="diff-code">${code}</span></div>`
          );
        });

        diffHunks.push({
          index: hunkIdx,
          startRowIdx,
          endRowIdx: rowsHtml.length - 1,
          type: hunkType
        });
      }
    }

    const total = unchanged + added + removed;
    const sim = total === 0 ? 100 : Math.round((unchanged / total) * 100);
    diffSimBadge.textContent = `Similarity: ${sim}%`;
    diffAddedBadge.textContent = `+${added} added`;
    diffRemovedBadge.textContent = `-${removed} removed`;
    diffOutput.innerHTML = rowsHtml.join('');

    if (diffHunks.length > 0) activeHunkIdx = 0;
    renderDiffRailMarkers(rowsHtml.length);
    if (activeHunkIdx === 0) {
      diffOutput.querySelectorAll('.diff-row[data-hunk="0"]').forEach((r) => r.classList.add('is-active-hunk'));
    }
    updateDiffNavUI();
    requestAnimationFrame(syncDiffRailThumb);
  }

  diffOriginal.addEventListener('input', renderDiff);
  diffModified.addEventListener('input', renderDiff);
  if (diffOutput) diffOutput.addEventListener('scroll', syncDiffRailThumb);
  window.addEventListener('resize', syncDiffRailThumb);

  if (btnDiffPrev) btnDiffPrev.addEventListener('click', () => stepDiffHunk(-1));
  if (btnDiffNext) btnDiffNext.addEventListener('click', () => stepDiffHunk(1));

  if (diffSideRail) {
    let isScrubbingRail = false;
    function scrubToPointer(clientY) {
      const rect = diffSideRail.getBoundingClientRect();
      if (rect.height <= 0) return;
      const ratio = Math.min(1, Math.max(0, (clientY - rect.top) / rect.height));
      const maxScroll = Math.max(0, diffOutput.scrollHeight - diffOutput.clientHeight);
      diffOutput.scrollTop = ratio * maxScroll;
      syncDiffRailThumb();
    }

    diffSideRail.addEventListener('pointerdown', (e) => {
      const marker = e.target.closest('.diff-marker');
      if (marker) {
        e.stopPropagation();
        goToHunk(Number(marker.dataset.hunk), true);
        return;
      }
      isScrubbingRail = true;
      if (diffSideRail.setPointerCapture) diffSideRail.setPointerCapture(e.pointerId);
      scrubToPointer(e.clientY);
    });

    diffSideRail.addEventListener('pointermove', (e) => {
      if (!isScrubbingRail) return;
      scrubToPointer(e.clientY);
    });

    const endScrub = () => {
      isScrubbingRail = false;
    };
    diffSideRail.addEventListener('pointerup', endScrub);
    diffSideRail.addEventListener('pointercancel', endScrub);
    diffSideRail.addEventListener('keydown', (e) => {
      if (e.key === 'ArrowDown') {
        e.preventDefault();
        stepDiffHunk(1);
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        stepDiffHunk(-1);
      }
    });
  }

  const SAMPLE_DIFF_A = `# Corelume Edge Gateway Configuration
service_name=corelume-gateway
server_host=api.corelumetech.in
port=8080
region=us-east-1
worker_threads=4
tls_min_version=TLSv1.2
cache_backend=memory
cache_ttl=300
cache_max_items=5000
rate_limit_enabled=false
rate_limit_rpm=600
cors_origins=https://corelumetech.in
log_level=info
log_format=text
enable_metrics=false
metrics_port=9090
health_check_path=/health
graceful_shutdown_sec=10
feature_json_tree=false
feature_diff_slider=false
feature_audio_sfx=legacy
max_payload_mb=5`;

  const SAMPLE_DIFF_B = `# Corelume Edge Gateway Configuration
service_name=corelume-gateway
server_host=edge.corelumetech.in
port=8443
region=us-east-1
worker_threads=8
tls_min_version=TLSv1.3
cache_backend=memory
cache_ttl=300
cache_max_items=10000
rate_limit_enabled=true
rate_limit_rpm=1200
cors_origins=https://corelumetech.in
log_level=warn
log_format=json
enable_metrics=true
metrics_port=9090
health_check_path=/healthz
graceful_shutdown_sec=15
feature_json_tree=true
feature_diff_slider=true
feature_audio_sfx=mechanical-v2
max_payload_mb=10`;

  $('btn-diff-sample').addEventListener('click', () => {
    diffOriginal.value = SAMPLE_DIFF_A;
    diffModified.value = SAMPLE_DIFF_B;
    renderDiff();
    showToast('Loaded sample diff');
  });

  $('btn-diff-swap').addEventListener('click', () => {
    const tmp = diffOriginal.value;
    diffOriginal.value = diffModified.value;
    diffModified.value = tmp;
    renderDiff();
    showToast('Swapped Original and Modified');
  });

  $('btn-diff-clear').addEventListener('click', () => {
    diffOriginal.value = '';
    diffModified.value = '';
    renderDiff();
    showToast('Cleared diff');
  });

  // Seed diff with sample so switching to Diff Checker is immediately useful
  diffOriginal.value = SAMPLE_DIFF_A;
  diffModified.value = SAMPLE_DIFF_B;
  renderDiff();

  // =========================================================
  // 5. Workspace 3: XSS-Safe Markdown Live Studio
  // =========================================================
  const mdInput = $('md-input');
  const mdPreview = $('md-preview');

  function sanitizeHref(rawUrl) {
    const trimmed = rawUrl.trim();
    if (/^(https?:\/\/|mailto:|#|\/)/i.test(trimmed)) {
      return trimmed;
    }
    return '#';
  }

  function renderInlineMarkdown(escapedLine) {
    // Extract inline code spans first so formatting inside `code` is preserved
    const codeSlots = [];
    let s = escapedLine.replace(/`([^`]+)`/g, (_, code) => {
      const idx = codeSlots.length;
      codeSlots.push(`<code>${code}</code>`);
      return `\u0000CODE${idx}\u0000`;
    });

    // Links [text](url) — raw escaped URL is unescaped slightly for &amp; check, kept safe
    s = s.replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, (_, label, href) => {
      const unescapedHref = href.replace(/&amp;/g, '&');
      const safe = escapeHtml(sanitizeHref(unescapedHref));
      return `<a href="${safe}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    });

    // Bold, Italic, Strikethrough
    s = s.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
    s = s.replace(/__([^_]+)__/g, '<strong>$1</strong>');
    s = s.replace(/~~([^~]+)~~/g, '<del>$1</del>');
    s = s.replace(/(^|[^*])\*([^*]+)\*(?!\*)/g, '$1<em>$2</em>');
    s = s.replace(/(^|[^_])_([^_]+)_(?!_)/g, '$1<em>$2</em>');

    // Restore inline code spans
    s = s.replace(/\u0000CODE(\d+)\u0000/g, (_, idx) => codeSlots[Number(idx)]);
    return s;
  }

  function markdownToSafeHtml(rawMd) {
    if (!rawMd.trim()) {
      return '<p style="color: var(--ink-subtle);">Markdown preview appears here...</p>';
    }

    // 1. Escape ALL HTML first for strict XSS safety
    const escaped = escapeHtml(rawMd.replace(/\r\n?/g, '\n'));

    // 2. Pull out fenced code blocks before block parsing
    const fenceBlocks = [];
    const withFencePlaceholders = escaped.replace(
      /^```([a-zA-Z0-9_-]*)\n([\s\S]*?)^```[ \t]*$/gm,
      (_, lang, code) => {
        const idx = fenceBlocks.length;
        const langAttr = lang ? ` class="language-${lang}"` : '';
        fenceBlocks.push(`<pre><code${langAttr}>${code.replace(/\n$/, '')}</code></pre>`);
        return `\u0000FENCE${idx}\u0000`;
      }
    );

    const lines = withFencePlaceholders.split('\n');
    const out = [];
    let i = 0;

    function isTableSeparator(line) {
      return /^\|?(\s*:?-{3,}:?\s*\|)+\s*:?-{3,}:?\s*\|?$/.test(line.trim());
    }

    function splitPipeRow(line) {
      let trimmed = line.trim();
      if (trimmed.startsWith('|')) trimmed = trimmed.slice(1);
      if (trimmed.endsWith('|')) trimmed = trimmed.slice(0, -1);
      return trimmed.split('|').map((c) => c.trim());
    }

    while (i < lines.length) {
      const line = lines[i];
      const trimmed = line.trim();

      if (!trimmed) {
        i++;
        continue;
      }

      // Fenced code placeholder
      const fenceMatch = trimmed.match(/^\u0000FENCE(\d+)\u0000$/);
      if (fenceMatch) {
        out.push(fenceBlocks[Number(fenceMatch[1])]);
        i++;
        continue;
      }

      // Horizontal Rule
      if (/^(?:-{3,}|\*{3,}|_{3,})$/.test(trimmed)) {
        out.push('<hr>');
        i++;
        continue;
      }

      // Heading (# to ######)
      const headingMatch = line.match(/^(#{1,6})\s+(.+)$/);
      if (headingMatch) {
        const level = headingMatch[1].length;
        out.push(`<h${level}>${renderInlineMarkdown(headingMatch[2].trim())}</h${level}>`);
        i++;
        continue;
      }

      // Blockquote (&gt; because escaped!)
      if (/^&gt;\s?/.test(trimmed)) {
        const quoteLines = [];
        while (i < lines.length && /^&gt;\s?/.test(lines[i].trim())) {
          quoteLines.push(lines[i].trim().replace(/^&gt;\s?/, ''));
          i++;
        }
        out.push(`<blockquote><p>${quoteLines.map(renderInlineMarkdown).join('<br>')}</p></blockquote>`);
        continue;
      }

      // GFM Pipe Table
      if (line.includes('|') && i + 1 < lines.length && isTableSeparator(lines[i + 1])) {
        const headers = splitPipeRow(line);
        i += 2;
        const rows = [];
        while (i < lines.length && lines[i].includes('|') && lines[i].trim()) {
          rows.push(splitPipeRow(lines[i]));
          i++;
        }
        const ths = headers.map((h) => `<th>${renderInlineMarkdown(h)}</th>`).join('');
        const trs = rows
          .map(
            (r) =>
              `<tr>${headers
                .map((_, cIdx) => `<td>${renderInlineMarkdown(r[cIdx] || '')}</td>`)
                .join('')}</tr>`
          )
          .join('');
        out.push(`<table><thead><tr>${ths}</tr></thead><tbody>${trs}</tbody></table>`);
        continue;
      }

      // Unordered List
      if (/^[-*+]\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^[-*+]\s+/.test(lines[i].trim())) {
          items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^[-*+]\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ul>${items.join('')}</ul>`);
        continue;
      }

      // Ordered List
      if (/^\d+\.\s+/.test(trimmed)) {
        const items = [];
        while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
          items.push(`<li>${renderInlineMarkdown(lines[i].trim().replace(/^\d+\.\s+/, ''))}</li>`);
          i++;
        }
        out.push(`<ol>${items.join('')}</ol>`);
        continue;
      }

      // Paragraph
      const paraLines = [];
      while (
        i < lines.length &&
        lines[i].trim() &&
        !/^(#{1,6}\s|&gt;\s?|[-*+]\s|\d+\.\s|(?:-{3,}|\*{3,}|_{3,})$|\u0000FENCE\d+\u0000$)/.test(
          lines[i].trim()
        )
      ) {
        paraLines.push(lines[i]);
        i++;
      }
      out.push(`<p>${paraLines.map(renderInlineMarkdown).join('<br>')}</p>`);
    }

    return out.join('\n');
  }

  function renderMarkdown() {
    mdPreview.innerHTML = markdownToSafeHtml(mdInput.value);
  }

  const SAMPLE_MD = `# Corelume Markdown Studio

Write **bold**, *italic*, ~~strikethrough~~, and \`inline_code()\` with strict XSS-safe escaping.

> All HTML tags like <script>alert("xss")</script> are automatically escaped before rendering.

## Release Checklist
- Zero server uploads
- Instant live HTML preview
- GitHub-style tables & fenced code

### Benchmark Table
| Workspace | Engine | Latency |
| --- | --- | --- |
| Workbench | 11 Case Modes | < 5ms |
| Diff Checker | LCS Line + Word | < 15ms |
| Data Converter | CSV / JSON / TSV | < 5ms |

\`\`\`js
const greet = (name) => \`Hello, \${name}!\`;
\`\`\`

---
Learn more at [Corelume Text Tools](https://text-tools.corelumetech.in/).`;

  mdInput.value = SAMPLE_MD;
  renderMarkdown();
  mdInput.addEventListener('input', renderMarkdown);

  $('btn-md-sample').addEventListener('click', () => {
    mdInput.value = SAMPLE_MD;
    renderMarkdown();
    showToast('Loaded sample Markdown');
  });

  $('btn-md-copy-html').addEventListener('click', () =>
    copyText(markdownToSafeHtml(mdInput.value), 'Copied rendered HTML!')
  );

  $('btn-md-download-md').addEventListener('click', () => {
    if (!mdInput.value.trim()) {
      showToast('Markdown editor is empty.');
      return;
    }
    downloadFile('document.md', mdInput.value, 'text/markdown;charset=utf-8');
  });

  $('btn-md-download-html').addEventListener('click', () => {
    if (!mdInput.value.trim()) {
      showToast('Markdown editor is empty.');
      return;
    }
    const bodyHtml = markdownToSafeHtml(mdInput.value);
    const fullDoc = `<!DOCTYPE html>\n<html lang="en">\n<head>\n<meta charset="UTF-8">\n<meta name="viewport" content="width=device-width, initial-scale=1.0">\n<title>Exported Markdown</title>\n<style>body{font-family:system-ui,sans-serif;max-width:780px;margin:40px auto;padding:0 20px;line-height:1.6;color:#161614;}pre{background:#f5f3ee;padding:14px;border-radius:8px;overflow:auto;}code{font-family:monospace;}table{border-collapse:collapse;width:100%;}th,td{border:1px solid #ccc;padding:8px 10px;text-align:left;}blockquote{border-left:3px solid #B36200;margin:0;padding:6px 14px;color:#555;}</style>\n</head>\n<body>\n${bodyHtml}\n</body>\n</html>`;
    downloadFile('document.html', fullDoc, 'text/html;charset=utf-8');
  });

  $('btn-md-clear').addEventListener('click', () => {
    mdInput.value = '';
    renderMarkdown();
    showToast('Cleared Markdown editor');
  });

  // =========================================================
  // 6. Workspace 4: Data Format Converter (CSV/JSON/TSV/MD)
  // =========================================================
  const convSourceSel = $('conv-source-format');
  const convTargetSel = $('conv-target-format');
  const convDetectedBadge = $('conv-detected-format');
  const convMetaBadge = $('conv-meta');
  const convInput = $('conv-input');
  const convOutput = $('conv-output');
  const convError = $('conv-error');

  function parseDelimited(text, delimiter) {
    const rows = [];
    let row = [];
    let field = '';
    let inQuotes = false;
    const normalized = text.replace(/\r\n?/g, '\n');

    for (let i = 0; i < normalized.length; i++) {
      const ch = normalized[i];
      if (inQuotes) {
        if (ch === '"') {
          if (normalized[i + 1] === '"') {
            field += '"';
            i++;
          } else {
            inQuotes = false;
          }
        } else {
          field += ch;
        }
      } else if (ch === '"') {
        inQuotes = true;
      } else if (ch === delimiter) {
        row.push(field);
        field = '';
      } else if (ch === '\n') {
        row.push(field);
        rows.push(row);
        row = [];
        field = '';
      } else {
        field += ch;
      }
    }
    if (field.length > 0 || row.length > 0) {
      row.push(field);
      rows.push(row);
    }

    const nonEmpty = rows.filter((r) => !(r.length === 1 && r[0] === ''));
    if (nonEmpty.length === 0) throw new Error('No tabular rows found.');
    const headers = nonEmpty[0].map((h, idx) => h.trim() || `col_${idx + 1}`);
    const dataRows = nonEmpty.slice(1).map((r) => headers.map((_, cIdx) => r[cIdx] ?? ''));
    return { headers, rows: dataRows };
  }

  function parseMarkdownTable(text) {
    const lines = text
      .replace(/\r\n?/g, '\n')
      .split('\n')
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length < 2) {
      throw new Error('Markdown table requires a header row and separator row.');
    }
    const splitPipe = (line) => {
      let s = line;
      if (s.startsWith('|')) s = s.slice(1);
      if (s.endsWith('|')) s = s.slice(0, -1);
      return s.split('|').map((c) => c.trim());
    };
    const headers = splitPipe(lines[0]);
    const hasSep = /^\|?(\s*:?-{2,}:?\s*\|?)+\s*$/.test(lines[1]);
    const bodyLines = hasSep ? lines.slice(2) : lines.slice(1);
    const rows = bodyLines.map((l) => {
      const cells = splitPipe(l);
      return headers.map((_, idx) => cells[idx] ?? '');
    });
    return { headers, rows };
  }

  function parseJsonTable(text) {
    const parsed = JSON.parse(text);
    const arr = Array.isArray(parsed) ? parsed : [parsed];
    if (arr.length === 0) throw new Error('JSON array is empty.');
    if (Array.isArray(arr[0])) {
      const headers = arr[0].map((v, i) => String(v ?? `col_${i + 1}`));
      const rows = arr.slice(1).map((r) => headers.map((_, i) => String(r[i] ?? '')));
      return { headers, rows };
    }
    const headerSet = new Set();
    arr.forEach((item) => {
      if (item && typeof item === 'object' && !Array.isArray(item)) {
        Object.keys(item).forEach((k) => headerSet.add(k));
      }
    });
    const headers = [...headerSet];
    if (headers.length === 0) throw new Error('JSON objects have no keys.');
    const rows = arr.map((item) =>
      headers.map((h) => {
        const val = item && typeof item === 'object' ? item[h] : '';
        if (val === null || val === undefined) return '';
        return typeof val === 'object' ? JSON.stringify(val) : String(val);
      })
    );
    return { headers, rows };
  }

  function detectDataFormat(text) {
    const trimmed = text.trim();
    if (!trimmed) return 'csv';
    if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
      try {
        JSON.parse(trimmed);
        return 'json';
      } catch (e) {
        // Might be malformed JSON or text; fall through if not clearly JSON
        if (/^[\[{]/.test(trimmed)) return 'json';
      }
    }
    const lines = trimmed.split(/\r?\n/);
    if (
      lines.length >= 2 &&
      lines[0].includes('|') &&
      /^\|?(\s*:?-{2,}:?\s*\|)+\s*:?-{2,}:?\s*\|?$/.test(lines[1].trim())
    ) {
      return 'markdown';
    }
    const sample = lines.slice(0, 5).join('\n');
    const tabCount = (sample.match(/\t/g) || []).length;
    const commaCount = (sample.match(/,/g) || []).length;
    if (tabCount > commaCount && tabCount > 0) return 'tsv';
    return 'csv';
  }

  function formatDelimitedCell(val, delimiter) {
    const s = String(val ?? '');
    if (s.includes(delimiter) || s.includes('"') || s.includes('\n')) {
      return `"${s.replace(/"/g, '""')}"`;
    }
    return s;
  }

  function serializeTable(table, target) {
    const { headers, rows } = table;
    if (target === 'json') {
      const objects = rows.map((r) => {
        const obj = {};
        headers.forEach((h, idx) => {
          const raw = r[idx] ?? '';
          if (raw !== '' && /^-?\d+(\.\d+)?$/.test(raw)) {
            obj[h] = Number(raw);
          } else if (raw === 'true') {
            obj[h] = true;
          } else if (raw === 'false') {
            obj[h] = false;
          } else {
            obj[h] = raw;
          }
        });
        return obj;
      });
      return JSON.stringify(objects, null, 2);
    }
    if (target === 'csv' || target === 'tsv') {
      const delim = target === 'tsv' ? '\t' : ',';
      const allRows = [headers, ...rows];
      return allRows
        .map((r) => r.map((cell) => formatDelimitedCell(cell, delim)).join(delim))
        .join('\n');
    }
    if (target === 'markdown') {
      const escPipe = (v) => String(v ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
      const headerLine = `| ${headers.map(escPipe).join(' | ')} |`;
      const sepLine = `| ${headers.map(() => '---').join(' | ')} |`;
      const bodyLines = rows.map((r) => `| ${r.map(escPipe).join(' | ')} |`);
      return [headerLine, sepLine, ...bodyLines].join('\n');
    }
    return '';
  }

  function runConverter() {
    const raw = convInput.value;
    convError.classList.remove('is-visible');
    convError.textContent = '';

    if (!raw.trim()) {
      convOutput.value = '';
      convDetectedBadge.textContent = 'Detected: —';
      convMetaBadge.textContent = '0 rows × 0 cols';
      return;
    }

    const srcChoice = convSourceSel.value;
    const detected = srcChoice === 'auto' ? detectDataFormat(raw) : srcChoice;
    const labels = { csv: 'CSV', json: 'JSON', tsv: 'TSV', markdown: 'Markdown Table' };
    convDetectedBadge.textContent = `Detected: ${labels[detected] || detected}`;

    try {
      let table;
      if (detected === 'json') table = parseJsonTable(raw);
      else if (detected === 'tsv') table = parseDelimited(raw, '\t');
      else if (detected === 'markdown') table = parseMarkdownTable(raw);
      else table = parseDelimited(raw, ',');

      convMetaBadge.textContent = `${table.rows.length} rows × ${table.headers.length} cols`;
      convOutput.value = serializeTable(table, convTargetSel.value);
    } catch (err) {
      convOutput.value = '';
      convMetaBadge.textContent = '0 rows × 0 cols';
      convError.textContent = `Parse error (${labels[detected]}): ${err.message}`;
      convError.classList.add('is-visible');
    }
  }

  const SAMPLE_CSV = `id,tool,category,client_side
1,"Corelume Text Utils",Editorial,true
2,"Corelume Diff Checker",Compare,true
3,"Corelume Markdown Studio",Publishing,true`;

  convInput.value = SAMPLE_CSV;
  runConverter();

  convInput.addEventListener('input', runConverter);
  convSourceSel.addEventListener('change', runConverter);
  convTargetSel.addEventListener('change', runConverter);

  $('btn-conv-sample').addEventListener('click', () => {
    convSourceSel.value = 'auto';
    convTargetSel.value = 'json';
    convInput.value = SAMPLE_CSV;
    runConverter();
    showToast('Loaded sample CSV data');
  });

  $('btn-conv-swap').addEventListener('click', () => {
    if (!convOutput.value) {
      showToast('No output to move.');
      return;
    }
    convInput.value = convOutput.value;
    convSourceSel.value = 'auto';
    runConverter();
    showToast('Moved output to input');
  });

  $('btn-conv-copy').addEventListener('click', () =>
    copyText(convOutput.value, 'Copied converted output!')
  );

  $('btn-conv-download').addEventListener('click', () => {
    if (!convOutput.value) {
      showToast('No output to download.');
      return;
    }
    const target = convTargetSel.value;
    const extMap = { json: 'json', csv: 'csv', tsv: 'tsv', markdown: 'md' };
    const mimeMap = {
      json: 'application/json;charset=utf-8',
      csv: 'text/csv;charset=utf-8',
      tsv: 'text/tab-separated-values;charset=utf-8',
      markdown: 'text/markdown;charset=utf-8'
    };
    downloadFile(`converted.${extMap[target] || 'txt'}`, convOutput.value, mimeMap[target]);
  });

  $('btn-conv-clear').addEventListener('click', () => {
    convInput.value = '';
    runConverter();
    showToast('Cleared converter');
  });

  // =========================================================
  // 7. Global Keyboard Shortcuts
  // =========================================================
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      closeAllModals();
      return;
    }

    // Undo / Redo inside Workbench (when textarea or non-input control is focused)
    const isCtrlOrCmd = e.ctrlKey || e.metaKey;
    const activeEl = document.activeElement;
    const isOtherInput =
      activeEl &&
      activeEl !== textInput &&
      (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA');
    if (isCtrlOrCmd && activeWorkspace === 'workbench' && !isOtherInput) {
      const key = e.key.toLowerCase();
      if (key === 'z' && !e.shiftKey) {
        e.preventDefault();
        performUndo();
        return;
      }
      if (key === 'y' || (key === 'z' && e.shiftKey)) {
        e.preventDefault();
        performRedo();
        return;
      }
    }

    // Diff Checker change navigation shortcuts (work even inside diff textareas for Alt+Arrows / F7)
    if (activeWorkspace === 'diff') {
      if ((e.altKey && e.key === 'ArrowDown') || (e.key === 'F7' && !e.shiftKey)) {
        e.preventDefault();
        stepDiffHunk(1);
        return;
      }
      if ((e.altKey && e.key === 'ArrowUp') || (e.key === 'F7' && e.shiftKey)) {
        e.preventDefault();
        stepDiffHunk(-1);
        return;
      }
    }

    // Ignore plain shortcuts while typing in form controls
    const tag = document.activeElement ? document.activeElement.tagName : '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (isCtrlOrCmd || e.altKey) return;

    if (activeWorkspace === 'diff') {
      const lower = e.key.toLowerCase();
      if (lower === 'n' || lower === 'j') {
        e.preventDefault();
        stepDiffHunk(1);
        return;
      }
      if (lower === 'p' || lower === 'k') {
        e.preventDefault();
        stepDiffHunk(-1);
        return;
      }
    }

    if (e.key === '?') {
      e.preventDefault();
      openBackdrop(shortcutsModal);
    } else if (e.key.toLowerCase() === 't') {
      e.preventDefault();
      if (themeBtn) themeBtn.click();
    } else if (e.key === '1') {
      switchWorkspace('workbench');
    } else if (e.key === '2') {
      switchWorkspace('diff');
    } else if (e.key === '3') {
      switchWorkspace('markdown');
    } else if (e.key === '4') {
      switchWorkspace('converter');
    }
  });

  // Initial sync
  updateUndoRedoButtons();
  refreshWorkbench();
})();
