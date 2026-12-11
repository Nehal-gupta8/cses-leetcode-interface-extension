(function () {
  const TEMPLATES = {
    cpp: `#include <bits/stdc++.h>
using namespace std;

int main() {
    ios::sync_with_stdio(false);
    cin.tie(nullptr);

    // Write your code here

    return 0;
}
`,
    python: `import sys

def solve():
    # Write your code here
    pass

if __name__ == "__main__":
    solve()
`
  };

  const taskIdMatch = window.location.pathname.match(/\/problemset\/task\/(\d+)/);
  if (!taskIdMatch) return;
  const taskId = taskIdMatch[1];

  const contentEl = document.querySelector(".content");
  if (!contentEl) return;

  const problemHTML = contentEl.innerHTML;

  // Pair up all <pre> tags as (Input, Output) test cases
  const preTags = Array.from(contentEl.querySelectorAll("pre"));
  const testCases = [];
  for (let i = 0; i + 1 < preTags.length; i += 2) {
    testCases.push({
      name: `Case ${testCases.length + 1}`,
      input: preTags[i].innerText.trim(),
      expected: preTags[i + 1].innerText.trim(),
      isCustom: false,
      lastResult: null
    });
  }

  // Always add a Custom Input tab at the end
  testCases.push({
    name: "Custom Input",
    input: testCases[0]?.input || "",
    expected: null,
    isCustom: true,
    lastResult: null
  });

  let activeTab = 0;
  let lastBatchSummary = null;
  let currentLang = "cpp";

  // Build Split UI with movable vertical & horizontal dividers
  document.body.classList.add("cses-lc-active");
  const container = document.createElement("div");
  container.id = "cses-lc-container";

  container.innerHTML = `
    <div id="cses-lc-left">${problemHTML}</div>
    <div id="cses-lc-v-splitter" title="Drag to resize panels"></div>
    <div id="cses-lc-right">
      <div id="cses-lc-toolbar">
        <select id="cses-lc-lang-select" title="Select Language">
          <option value="cpp">C++20 (GCC)</option>
          <option value="python">Python 3</option>
        </select>
        <div>
          <button id="cses-lc-run" class="cses-lc-btn">Run</button>
          <button id="cses-lc-submit" class="cses-lc-btn">Submit</button>
        </div>
      </div>
      <div id="cses-lc-editor-wrap">
        <pre id="cses-lc-highlight" aria-hidden="true"></pre>
        <textarea id="cses-lc-editor" spellcheck="false" autocomplete="off" autocorrect="off" autocapitalize="off"></textarea>
      </div>
      <div id="cses-lc-h-splitter" title="Drag to resize console"></div>
      <div id="cses-lc-bottom">
        <div id="cses-lc-tabs"></div>
        <div id="cses-lc-console"></div>
      </div>
    </div>
  `;

  document.body.appendChild(container);

  const leftPanel = document.getElementById("cses-lc-left");
  const rightPanel = document.getElementById("cses-lc-right");
  const bottomPanel = document.getElementById("cses-lc-bottom");
  const vSplitter = document.getElementById("cses-lc-v-splitter");
  const hSplitter = document.getElementById("cses-lc-h-splitter");

  const langSelectEl = document.getElementById("cses-lc-lang-select");
  const editor = document.getElementById("cses-lc-editor");
  const highlightEl = document.getElementById("cses-lc-highlight");
  const tabsEl = document.getElementById("cses-lc-tabs");
  const consoleEl = document.getElementById("cses-lc-console");
  const runBtn = document.getElementById("cses-lc-run");
  const submitBtn = document.getElementById("cses-lc-submit");

  // Restore saved panel sizes & preferred language
  chrome.storage.local.get(["cses_left_width", "cses_bottom_height", "cses_preferred_lang"], (res) => {
    if (res.cses_left_width) leftPanel.style.width = res.cses_left_width;
    if (res.cses_bottom_height) bottomPanel.style.height = res.cses_bottom_height;
    if (res.cses_preferred_lang && TEMPLATES[res.cses_preferred_lang]) {
      currentLang = res.cses_preferred_lang;
      langSelectEl.value = currentLang;
    }
    loadCodeForLanguage(currentLang);
  });

  function getCodeStorageKey(lang) {
    return lang === "cpp" ? `cses_code_${taskId}` : `cses_code_${lang}_${taskId}`;
  }

  function loadCodeForLanguage(lang) {
    const key = getCodeStorageKey(lang);
    chrome.storage.local.get([key], (res) => {
      editor.value = res[key] !== undefined ? res[key] : TEMPLATES[lang];
      updateHighlight();
    });
  }

  langSelectEl.addEventListener("change", (e) => {
    currentLang = e.target.value;
    chrome.storage.local.set({ cses_preferred_lang: currentLang });
    loadCodeForLanguage(currentLang);
  });

  // Vertical Divider Drag Logic
  let isDraggingV = false;
  vSplitter.addEventListener("mousedown", (e) => {
    e.preventDefault();
    isDraggingV = true;
    vSplitter.classList.add("dragging");
    document.body.style.cursor = "col-resize";
    document.body.style.userSelect = "none";
  });

  // Horizontal Divider Drag Logic
  let isDraggingH = false;
  hSplitter.addEventListener("mousedown", (e) => {
    e.preventDefault();
    isDraggingH = true;
    hSplitter.classList.add("dragging");
    document.body.style.cursor = "row-resize";
    document.body.style.userSelect = "none";
  });

  document.addEventListener("mousemove", (e) => {
    if (isDraggingV) {
      const containerRect = container.getBoundingClientRect();
      const newLeftWidth = e.clientX - containerRect.left;
      const minW = 240;
      const maxW = containerRect.width * 0.75;
      if (newLeftWidth >= minW && newLeftWidth <= maxW) {
        leftPanel.style.width = `${newLeftWidth}px`;
      }
    }

    if (isDraggingH) {
      const rightRect = rightPanel.getBoundingClientRect();
      const newBottomHeight = rightRect.bottom - e.clientY;
      const minH = 90;
      const maxH = rightRect.height * 0.75;
      if (newBottomHeight >= minH && newBottomHeight <= maxH) {
        bottomPanel.style.height = `${newBottomHeight}px`;
      }
    }
  });

  document.addEventListener("mouseup", () => {
    if (isDraggingV) {
      isDraggingV = false;
      vSplitter.classList.remove("dragging");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      chrome.storage.local.set({ cses_left_width: leftPanel.style.width });
    }
    if (isDraggingH) {
      isDraggingH = false;
      hSplitter.classList.remove("dragging");
      document.body.style.cursor = "";
      document.body.style.userSelect = "";
      chrome.storage.local.set({ cses_bottom_height: bottomPanel.style.height });
    }
  });

  // Find matching bracket indices around the cursor (like VS Code)
  function findMatchingBrackets(code, pos) {
    const openToClose = { "(": ")", "{": "}", "[": "]" };
    const closeToOpen = { ")": "(", "}": "{", "]": "[" };

    // Check character immediately before cursor, or directly at cursor
    let targetIdx = -1;
    if (pos > 0 && (openToClose[code[pos - 1]] || closeToOpen[code[pos - 1]])) {
      targetIdx = pos - 1;
    } else if (pos < code.length && (openToClose[code[pos]] || closeToOpen[code[pos]])) {
      targetIdx = pos;
    }

    if (targetIdx === -1) return null;

    const ch = code[targetIdx];
    if (openToClose[ch]) {
      const targetClose = openToClose[ch];
      let depth = 0;
      for (let i = targetIdx; i < code.length; i++) {
        if (code[i] === ch) depth++;
        else if (code[i] === targetClose) {
          depth--;
          if (depth === 0) return new Set([targetIdx, i]);
        }
      }
    } else if (closeToOpen[ch]) {
      const targetOpen = closeToOpen[ch];
      let depth = 0;
      for (let i = targetIdx; i >= 0; i--) {
        if (code[i] === ch) depth++;
        else if (code[i] === targetOpen) {
          depth--;
          if (depth === 0) return new Set([i, targetIdx]);
        }
      }
    }
    return null;
  }

  // Helper to escape plain text and highlight matched bracket indices
  function formatPlainSegment(segment, startOffset, matchedSet) {
    if (!matchedSet) return escapeHtml(segment);
    let out = "";
    for (let i = 0; i < segment.length; i++) {
      const globalIdx = startOffset + i;
      const escaped = escapeHtml(segment[i]);
      if (matchedSet.has(globalIdx)) {
        out += `<span class="tok-bracket-match">${escaped}</span>`;
      } else {
        out += escaped;
      }
    }
    return out;
  }

  // VS Code Dark+ C++ Syntax Highlighter
  function highlightCpp(code, matchedSet) {
    const tokenRegex =
      /(\/\/[^\n]*|\/\*[\s\S]*?\*\/)|(#\s*[a-zA-Z_]+[^\n]*)|("(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(if|else|for|while|do|switch|case|default|break|continue|return|goto|try|catch|throw|using|namespace|typedef|template|typename|sizeof|alignof|decltype|noexcept)\b|\b(int|long|short|char|bool|float|double|void|auto|const|constexpr|static|extern|inline|virtual|override|final|struct|class|enum|union|public|private|protected|signed|unsigned|true|false|nullptr|NULL|this|new|delete|operator)\b|\b(vector|string|pair|tuple|array|map|unordered_map|set|unordered_set|multiset|multimap|stack|queue|priority_queue|deque|list|bitset|istream|ostream|ifstream|ofstream|stringstream|size_t|ll|ull|ld|vi|vll|pii|pll)\b|\b(cin|cout|cerr|clog|endl|printf|scanf|getline|ios|sync_with_stdio|tie|min|max|swap|sort|reverse|lower_bound|upper_bound|binary_search|push_back|pop_back|emplace_back|front|back|begin|end|size|empty|clear|insert|erase|find|count|make_pair|make_tuple|first|second|abs|sqrt|pow|gcd|lcm|memset|memcpy)\b|\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[uUlLfF]*)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

    let result = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(code)) !== null) {
      if (match.index > lastIndex) {
        result += formatPlainSegment(code.slice(lastIndex, match.index), lastIndex, matchedSet);
      }

      const full = escapeHtml(match[0]);
      if (match[1]) result += `<span class="tok-comment">${full}</span>`;
      else if (match[2]) result += `<span class="tok-preproc">${full}</span>`;
      else if (match[3]) result += `<span class="tok-string">${full}</span>`;
      else if (match[4]) result += `<span class="tok-keyword">${full}</span>`;
      else if (match[5]) result += `<span class="tok-type">${full}</span>`;
      else if (match[6]) result += `<span class="tok-stl">${full}</span>`;
      else if (match[7]) result += `<span class="tok-io">${full}</span>`;
      else if (match[8]) result += `<span class="tok-number">${full}</span>`;
      else if (match[9]) result += `<span class="tok-func">${full}</span>`;
      else result += full;

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < code.length) {
      result += formatPlainSegment(code.slice(lastIndex), lastIndex, matchedSet);
    }

    if (code.endsWith("\n")) result += " ";
    return result;
  }

  // VS Code Dark+ Python Syntax Highlighter
  function highlightPython(code, matchedSet) {
    const tokenRegex =
      /(#[^\n]*)|("""[\s\S]*?"""|'''[\s\S]*?'''|"(?:\\.|[^"\\])*"|'(?:\\.|[^'\\])*')|\b(if|elif|else|for|while|break|continue|return|pass|try|except|finally|raise|with|as|import|from|yield|assert|del|global|nonlocal|in|is|not|and|or)\b|\b(def|class|lambda|async|await|True|False|None|self|cls)\b|\b(int|str|float|bool|list|dict|set|tuple|bytes|bytearray|complex|frozenset|object|type|range|enumerate|zip|map|filter)\b|\b(print|input|len|sum|min|max|abs|sorted|reversed|any|all|ord|chr|bin|hex|oct|pow|divmod|round|open|isinstance|issubclass|hasattr|getattr|setattr)\b|\b(\d+(?:\.\d+)?(?:[eE][+-]?\d+)?[jJ]?)\b|\b([a-zA-Z_]\w*)(?=\s*\()/g;

    let result = "";
    let lastIndex = 0;
    let match;

    while ((match = tokenRegex.exec(code)) !== null) {
      if (match.index > lastIndex) {
        result += formatPlainSegment(code.slice(lastIndex, match.index), lastIndex, matchedSet);
      }

      const full = escapeHtml(match[0]);
      if (match[1]) result += `<span class="tok-comment">${full}</span>`;
      else if (match[2]) result += `<span class="tok-string">${full}</span>`;
      else if (match[3]) result += `<span class="tok-keyword">${full}</span>`;
      else if (match[4]) result += `<span class="tok-type">${full}</span>`;
      else if (match[5]) result += `<span class="tok-stl">${full}</span>`;
      else if (match[6]) result += `<span class="tok-io">${full}</span>`;
      else if (match[7]) result += `<span class="tok-number">${full}</span>`;
      else if (match[8]) result += `<span class="tok-func">${full}</span>`;
      else result += full;

      lastIndex = tokenRegex.lastIndex;
    }

    if (lastIndex < code.length) {
      result += formatPlainSegment(code.slice(lastIndex), lastIndex, matchedSet);
    }

    if (code.endsWith("\n")) result += " ";
    return result;
  }

  function updateHighlight() {
    const matchedSet = findMatchingBrackets(editor.value, editor.selectionStart);
    highlightEl.innerHTML =
      currentLang === "python"
        ? highlightPython(editor.value, matchedSet)
        : highlightCpp(editor.value, matchedSet);
    syncScroll();
  }

  function syncScroll() {
    highlightEl.scrollTop = editor.scrollTop;
    highlightEl.scrollLeft = editor.scrollLeft;
  }

  function saveEditorState() {
    updateHighlight();
    chrome.storage.local.set({ [getCodeStorageKey(currentLang)]: editor.value });
  }

  editor.addEventListener("input", saveEditorState);
  editor.addEventListener("scroll", syncScroll);
  editor.addEventListener("click", updateHighlight);
  editor.addEventListener("keyup", updateHighlight);
  editor.addEventListener("select", updateHighlight);

  // VS Code-style Tab, Shift+Tab, Smart Enter Auto-Indent, and Auto-Close Pairs
  const PAIRS = { "{": "}", "(": ")", "[": "]", '"': '"', "'": "'" };
  const CLOSERS = new Set(["}", ")", "]", '"', "'"]);

  editor.addEventListener("keydown", (e) => {
    const start = editor.selectionStart;
    const end = editor.selectionEnd;
    const val = editor.value;

    // 1. Tab & Shift+Tab (4-space indent / unindent)
    if (e.key === "Tab") {
      e.preventDefault();
      if (e.shiftKey) {
        const lineStart = val.lastIndexOf("\n", start - 1) + 1;
        const linePrefix = val.slice(lineStart, lineStart + 4);
        const spacesToRemove = linePrefix.match(/^ {1,4}/)?.[0].length || 0;
        if (spacesToRemove > 0) {
          editor.value = val.slice(0, lineStart) + val.slice(lineStart + spacesToRemove);
          editor.selectionStart = editor.selectionEnd = Math.max(lineStart, start - spacesToRemove);
          saveEditorState();
        }
      } else {
        editor.value = val.slice(0, start) + "    " + val.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 4;
        saveEditorState();
      }
      return;
    }

    // 2. Smart Enter Auto-Indent (like VS Code)
    if (e.key === "Enter") {
      e.preventDefault();
      const lineStart = val.lastIndexOf("\n", start - 1) + 1;
      const currentLine = val.slice(lineStart, start);
      const baseIndent = currentLine.match(/^[ ]*/)[0];
      const trimmedBefore = currentLine.trimEnd();
      const charBefore = trimmedBefore.slice(-1);
      const charAfter = val[end] || "";

      if (charBefore === "{" && charAfter === "}") {
        const innerIndent = baseIndent + "    ";
        const insert = `\n${innerIndent}\n${baseIndent}`;
        editor.value = val.slice(0, start) + insert + val.slice(end);
        editor.selectionStart = editor.selectionEnd = start + 1 + innerIndent.length;
        saveEditorState();
        return;
      }

      const shouldIncreaseIndent =
        charBefore === "{" || (currentLang === "python" && charBefore === ":");
      const nextIndent = shouldIncreaseIndent ? baseIndent + "    " : baseIndent;

      editor.value = val.slice(0, start) + "\n" + nextIndent + val.slice(end);
      editor.selectionStart = editor.selectionEnd = start + 1 + nextIndent.length;
      saveEditorState();
      return;
    }

    // 3. Step over closing bracket/quote if already present right after cursor
    if (CLOSERS.has(e.key) && start === end && val[start] === e.key) {
      e.preventDefault();
      editor.selectionStart = editor.selectionEnd = start + 1;
      updateHighlight();
      return;
    }

    // 4. Auto-close opening bracket/quote
    if (PAIRS[e.key] && start === end) {
      e.preventDefault();
      const close = PAIRS[e.key];
      editor.value = val.slice(0, start) + e.key + close + val.slice(end);
      editor.selectionStart = editor.selectionEnd = start + 1;
      saveEditorState();
    }
  });

  function renderTabs() {
    tabsEl.innerHTML = testCases
      .map((tc, idx) => {
        let statusIcon = "";
        let statusClass = "";
        if (!tc.isCustom && tc.lastResult) {
          statusIcon = tc.lastResult.passed ? " ✓" : " ✗";
          statusClass = tc.lastResult.passed ? "tab-pass" : "tab-fail";
        }
        return `<button class="cses-lc-tab ${idx === activeTab ? "active" : ""} ${statusClass}" data-idx="${idx}">${tc.name}${statusIcon}</button>`;
      })
      .join("");

    tabsEl.querySelectorAll(".cses-lc-tab").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeTab = Number(btn.dataset.idx);
        renderTabs();
        renderConsole();
      });
    });
  }

  function renderConsole() {
    const tc = testCases[activeTab];

    if (lastBatchSummary?.compileError && !tc.isCustom) {
      consoleEl.innerHTML = `
        <div class="cses-lc-fail">Compilation Error</div>
        <div class="cses-lc-box">${escapeHtml(lastBatchSummary.compileError)}</div>
      `;
      return;
    }

    if (tc.isCustom) {
      const res = tc.lastResult;
      let statusHtml = "";
      let outputHtml = "";

      if (res) {
        if (res.errorType) {
          statusHtml = `<div class="cses-lc-fail">${escapeHtml(res.errorType)}</div>`;
          outputHtml = `<div class="cses-lc-box">${escapeHtml(res.errorMsg)}</div>`;
        } else {
          statusHtml = `<div class="cses-lc-pass">✓ Executed Custom Input</div>`;
          outputHtml = `
            <div class="cses-lc-label">Your Output:</div>
            <div class="cses-lc-box">${escapeHtml(res.actual || "(empty)")}</div>
          `;
        }
      }

      consoleEl.innerHTML = `
        ${statusHtml}
        <div class="cses-lc-label">Custom Input (stdin):</div>
        <textarea id="cses-lc-custom-input" placeholder="Enter custom input here...">${escapeHtml(tc.input)}</textarea>
        ${outputHtml}
      `;
      document.getElementById("cses-lc-custom-input").addEventListener("input", (e) => {
        tc.input = e.target.value;
      });
      return;
    }

    let summaryBanner = "";
    if (lastBatchSummary && !lastBatchSummary.compileError) {
      const allPassed = lastBatchSummary.passedCount === lastBatchSummary.totalCount;
      summaryBanner = `
        <div class="cses-lc-summary ${allPassed ? "pass" : "fail"}">
          ${
            allPassed
              ? `✓ All ${lastBatchSummary.totalCount} Sample Cases Passed`
              : `✗ ${lastBatchSummary.passedCount} / ${lastBatchSummary.totalCount} Sample Cases Passed`
          }
        </div>
      `;
    }

    const res = tc.lastResult;
    if (!res) {
      consoleEl.innerHTML = `
        <div class="cses-lc-label">Input:</div>
        <div class="cses-lc-box">${escapeHtml(tc.input)}</div>
        <div class="cses-lc-label">Expected Output:</div>
        <div class="cses-lc-box">${escapeHtml(tc.expected)}</div>
      `;
      return;
    }

    if (res.errorType) {
      consoleEl.innerHTML = `
        ${summaryBanner}
        <div class="cses-lc-fail">${escapeHtml(tc.name)}: ${escapeHtml(res.errorType)}</div>
        <div class="cses-lc-box">${escapeHtml(res.errorMsg)}</div>
        <div class="cses-lc-label">Input:</div>
        <div class="cses-lc-box">${escapeHtml(tc.input)}</div>
      `;
      return;
    }

    consoleEl.innerHTML = `
      ${summaryBanner}
      <div class="${res.passed ? "cses-lc-pass" : "cses-lc-fail"}">
        ${res.passed ? `✓ ${tc.name}: Accepted` : `✗ ${tc.name}: Wrong Answer`}
      </div>
      <div class="cses-lc-label">Input:</div>
      <div class="cses-lc-box">${escapeHtml(tc.input)}</div>
      <div class="cses-lc-label">Your Output:</div>
      <div class="cses-lc-box">${escapeHtml(res.actual || "(empty)")}</div>
      <div class="cses-lc-label">Expected Output:</div>
      <div class="cses-lc-box">${escapeHtml(tc.expected)}</div>
    `;
  }

  function runSingleCase(code, stdin, lang) {
    return new Promise((resolve) => {
      chrome.runtime.sendMessage({ action: "RUN_CODE", code, stdin, lang }, (response) => {
        if (chrome.runtime.lastError || !response || !response.success) {
          const errMsg = chrome.runtime.lastError?.message || response?.error || "Unknown error";
          resolve({ errorType: "Execution Error", errorMsg: errMsg });
          return;
        }

        const data = response.data;
        if (data.compiler_error) {
          resolve({ errorType: "Compilation Error", errorMsg: data.compiler_error, isCompileError: true });
          return;
        }

        const actual = (data.program_output || "").trim();
        const runtimeErr = (data.program_error || "").trim();
        const exitCode = String(data.status || "0");

        if (exitCode !== "0") {
          resolve({
            errorType: `Runtime Error (Exit Code ${exitCode})`,
            errorMsg: runtimeErr || actual || "Program crashed"
          });
          return;
        }

        resolve({ actual });
      });
    });
  }

  renderTabs();
  renderConsole();

  // Run all sample test cases together
  runBtn.addEventListener("click", async () => {
    const currentTc = testCases[activeTab];
    runBtn.disabled = true;
    runBtn.textContent = "Running...";

    if (currentTc.isCustom) {
      consoleEl.innerHTML = `<div style="color:#9ca3af;">Running Custom Input...</div>`;
      const res = await runSingleCase(editor.value, currentTc.input, currentLang);
      currentTc.lastResult = res.errorType
        ? { passed: false, errorType: res.errorType, errorMsg: res.errorMsg }
        : { passed: true, actual: res.actual };

      runBtn.disabled = false;
      runBtn.textContent = "Run";
      renderConsole();
      return;
    }

    const sampleCases = testCases.filter((tc) => !tc.isCustom);
    const langLabel = currentLang === "python" ? "Python 3" : "C++20";
    consoleEl.innerHTML = `<div style="color:#9ca3af;">Running ${langLabel} on all ${sampleCases.length} sample test cases...</div>`;

    const results = await Promise.all(
      sampleCases.map((tc) => runSingleCase(editor.value, tc.input, currentLang))
    );

    const compileErr = results.find((r) => r.isCompileError);
    if (compileErr) {
      lastBatchSummary = { passedCount: 0, totalCount: sampleCases.length, compileError: compileErr.errorMsg };
      sampleCases.forEach((tc) => {
        tc.lastResult = { passed: false, errorType: "Compilation Error", errorMsg: compileErr.errorMsg };
      });
    } else {
      let passedCount = 0;
      sampleCases.forEach((tc, i) => {
        const res = results[i];
        if (res.errorType) {
          tc.lastResult = { passed: false, errorType: res.errorType, errorMsg: res.errorMsg };
        } else {
          const passed = res.actual === tc.expected;
          if (passed) passedCount++;
          tc.lastResult = { passed, actual: res.actual };
        }
      });
      lastBatchSummary = { passedCount, totalCount: sampleCases.length, compileError: null };

      const firstFailIdx = testCases.findIndex((tc) => !tc.isCustom && !tc.lastResult.passed);
      if (firstFailIdx !== -1) {
        activeTab = firstFailIdx;
      }
    }

    runBtn.disabled = false;
    runBtn.textContent = "Run";
    renderTabs();
    renderConsole();
  });

  // Submit directly to CSES using its real upload form
  submitBtn.addEventListener("click", async () => {
    submitBtn.disabled = true;
    submitBtn.textContent = "Submitting...";
    consoleEl.innerHTML = `<div style="color:#9ca3af;">Submitting ${currentLang === "python" ? "Python 3" : "C++"} solution to CSES...</div>`;

    try {
      const submitUrl = `https://cses.fi/problemset/submit/${taskId}/`;
      const pageRes = await fetch(submitUrl, { credentials: "include" });
      const pageText = await pageRes.text();

      const doc = new DOMParser().parseFromString(pageText, "text/html");
      const form =
        doc.querySelector('form[action*="/submit"]') ||
        Array.from(doc.querySelectorAll("form")).find((f) => f.querySelector('input[type="file"]'));

      if (!form || !form.querySelector('input[name="csrf_token"]')) {
        throw new Error("Could not locate the CSES upload form. Make sure you are logged in.");
      }

      const formData = new FormData(form);

      const langSelect = form.querySelector('select[name="lang"]');
      if (langSelect) {
        const targetOpt = Array.from(langSelect.options).find((o) =>
          currentLang === "python"
            ? o.value.toLowerCase().includes("python") || o.text.toLowerCase().includes("python")
            : o.value === "C++" || o.text.includes("C++")
        );
        if (targetOpt) formData.set("lang", targetOpt.value);
      }

      const optSelect = form.querySelector('select[name="option"]');
      if (optSelect) {
        if (currentLang === "python") {
          const pyOpt = Array.from(optSelect.options).find(
            (o) => o.value.includes("3") || o.text.includes("Python 3") || o.value.toLowerCase().includes("pypy")
          );
          if (pyOpt) formData.set("option", pyOpt.value);
        } else {
          const verOpt = Array.from(optSelect.options).find(
            (o) => o.value.includes("20") || o.value.includes("17")
          );
          if (verOpt) formData.set("option", verOpt.value);
        }
      }

      const fileName = currentLang === "python" ? "solution.py" : "solution.cpp";
      const mimeType = currentLang === "python" ? "text/x-python" : "text/x-c++src";
      const fileBlob = new Blob([editor.value], { type: mimeType });
      formData.set("file", fileBlob, fileName);

      const actionAttr = form.getAttribute("action");
      const postUrl = actionAttr ? new URL(actionAttr, submitUrl).href : submitUrl;

      const postRes = await fetch(postUrl, {
        method: "POST",
        body: formData,
        credentials: "include"
      });

      const responseHtml = await postRes.text();

      if (postRes.url.includes("/problemset/submit/")) {
        const errDoc = new DOMParser().parseFromString(responseHtml, "text/html");
        const errMsg =
          errDoc.querySelector(".error, .alert")?.innerText || "CSES rejected the submission form.";
        throw new Error(errMsg);
      }

      window.location.href = postRes.url;
    } catch (err) {
      consoleEl.innerHTML = `<div class="cses-lc-fail">Submit failed: ${escapeHtml(err.message)}</div>`;
      submitBtn.disabled = false;
      submitBtn.textContent = "Submit";
    }
  });

  function escapeHtml(str) {
    return String(str).replace(/[&<>"']/g, (m) => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }
})();