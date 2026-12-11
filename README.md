# CSES LeetCode Interface

A lightweight Chrome Extension (Manifest V3) that transforms the [CSES Problem Set](https://cses.fi/problemset/) task pages into a dark-mode, split-screen **LeetCode-style coding environment** with **C++20** and **Python 3** support.

## Features

- **Split-Screen Workspace:** Problem statement on the left, code editor and test runner on the right.
- **Draggable Resizable Panels:** Slide the vertical divider between the problem and editor, or the horizontal divider above the console—layout dimensions persist automatically.
- **VS Code Dark+ Syntax Highlighting:** Custom zero-dependency tokenizer with Dark+ colors for both **C++20** and **Python 3**, plus auto-closing brackets/quotes and Tab indentation.
- **Multi-Case Sample Runner & Custom Input:** Automatically parses all example `Input` / `Output` pairs on a CSES problem page, runs them in parallel on **Run**, and includes a **Custom Input** tab.
- **Multi-Provider Execution Fallback:** Executes code via Judge0 CE with automatic fallback to Wandbox and CodeX.
- **One-Click CSES Submission:** Submits your solution directly to CSES using your active logged-in session and redirects to the verdict page.
- **Auto-Save Per Problem & Language:** Automatically saves your C++ and Python solutions separately in `chrome.storage.local` for every CSES task.

## Project Structure

```text
cses-leetcode-interface/
├── cses-leetcode-ext/
│   ├── manifest.json    # Chrome Extension Manifest V3 configuration & permissions
│   ├── background.js    # Service worker handling C++/Python compilation & execution
│   ├── content.js       # Split UI, syntax highlighter, test runner, and CSES submitter
│   └── styles.css       # Dark-mode layout, VS Code token colors, and draggable splitters
└── README.md            # Documentation
```

## How to Install & Run the Extension

### Step 1: Download the Code
- **Using Git:**
  ```bash
  git clone https://github.com/Nehal-gupta8/cses-leetcode-interface.git
  ```
- **Or via ZIP:** Click the green **`<> Code`** button at the top of this repository → **Download ZIP** → extract the folder on your computer.

### Step 2: Load the Extension in Google Chrome
1. Open Google Chrome and go to `chrome://extensions/`.
2. Turn on **Developer mode** using the toggle switch in the top-right corner.
3. Click the **Load unpacked** button in the top-left corner.
4. Select the **`cses-leetcode-ext`** folder (the inner folder containing `manifest.json`).
5. Verify that **CSES LeetCode Interface** appears in your extensions list and is enabled.

### Step 3: Use It on CSES
1. Go to [CSES Problem Set](https://cses.fi/problemset/) and log in to your account (required for submitting solutions).
2. Open any problem page (for example, [Permutations](https://cses.fi/problemset/task/1070)). The split-screen LeetCode interface will load automatically.

