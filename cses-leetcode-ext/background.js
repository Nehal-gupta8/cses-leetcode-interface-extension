async function fetchWithTimeout(url, options, timeoutMs = 12000) {
  const controller = new AbortController();
  const id = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, { ...options, signal: controller.signal });
    clearTimeout(id);
    return res;
  } catch (err) {
    clearTimeout(id);
    throw err;
  }
}

// Provider 1: Judge0 CE Public API (Primary - very reliable for Python & C++)
async function runViaJudge0(lang, code, stdin) {
  // 71 = Python (3.8.1+), 54 = C++ (GCC 9.2.0)
  const language_id = lang === "python" ? 71 : 54;
  const res = await fetchWithTimeout(
    "https://ce.judge0.com/submissions?base64_encoded=false&wait=true",
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ source_code: code, language_id, stdin })
    }
  );
  if (!res.ok) throw new Error(`Judge0 HTTP ${res.status}`);
  const data = await res.json();

  if (data.compile_output) {
    return { compiler_error: data.compile_output };
  }
  const statusId = data.status?.id || 3;
  // Status 3 = Accepted (ran cleanly with exit code 0)
  if (statusId !== 3 && statusId !== 4) {
    return {
      status: String(statusId),
      program_error: data.stderr || data.status?.description || "Runtime Error",
      program_output: data.stdout || ""
    };
  }
  return {
    status: "0",
    program_output: data.stdout || "",
    program_error: data.stderr || ""
  };
}

// Provider 2: Wandbox API (Fallback 1)
async function runViaWandbox(lang, code, stdin) {
  const compiler = lang === "python" ? "cpython-3.12.7" : "gcc-head";
  const payload = { compiler, code, stdin };
  if (lang === "cpp") payload.options = "warning,gnu++20";

  const res = await fetchWithTimeout("https://wandbox.org/api/compile.json", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) throw new Error(`Wandbox HTTP ${res.status}`);
  const data = await res.json();

  if ((data.program_error || "").includes("catatonit")) {
    throw new Error("Wandbox container error");
  }
  return data;
}

// Provider 3: CodeX API (Fallback 2)
async function runViaCodeX(lang, code, stdin) {
  const language = lang === "python" ? "py" : "cpp";
  const res = await fetchWithTimeout("https://api.codex.jaagrav.in", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ code, language, input: stdin })
  });
  if (!res.ok) throw new Error(`CodeX HTTP ${res.status}`);
  const data = await res.json();

  if (data.error) {
    return { compiler_error: data.error };
  }
  return {
    status: "0",
    program_output: data.output || ""
  };
}

chrome.runtime.onMessage.addListener((request, sender, sendResponse) => {
  if (request.action === "RUN_CODE") {
    (async () => {
      const lang = request.lang === "python" ? "python" : "cpp";
      const providers = [runViaJudge0, runViaWandbox, runViaCodeX];
      let lastError = null;

      for (const provider of providers) {
        try {
          const data = await provider(lang, request.code, request.stdin);
          sendResponse({ success: true, data });
          return;
        } catch (err) {
          lastError = err;
        }
      }

      sendResponse({
        success: false,
        error: `All execution servers failed (${lastError?.message || "Network error"}). Check your internet connection.`
      });
    })();

    return true;
  }
});