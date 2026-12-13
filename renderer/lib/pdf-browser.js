const fs = require("fs");
const os = require("os");
const path = require("path");

const PDF_BROWSER_REQUIRED = "PDF export requires Chrome, Edge, Brave, or Chromium.";
const PDF_BROWSER_MISSING = `${PDF_BROWSER_REQUIRED} Install a supported browser, set CGCE_RENDER_BROWSER_PATH to its executable, or use --no-pdf for a data-only export.`;

function findChromeExecutable({
  platform = process.platform,
  env = process.env,
  home = os.homedir(),
  isExecutable = isExecutableFile
} = {}) {
  const overrides = [env.CGCE_RENDER_BROWSER_PATH, env.CHROME_PATH, env.HUAWEI_BROWSER_PATH];
  return [...overrides, ...installedBrowserPaths(platform, env, home)].find((candidate) => candidate && isExecutable(candidate)) || "";
}

function installedBrowserPaths(platform, env, home) {
  if (platform === "darwin") {
    const roots = ["/Applications", path.posix.join(home, "Applications")];
    const browsers = ["Google Chrome", "Microsoft Edge", "Brave Browser", "Chromium"];
    return browsers.flatMap((name) => roots.map((root) => path.posix.join(root, `${name}.app`, "Contents", "MacOS", name)));
  }

  if (platform === "win32") {
    const roots = [env.PROGRAMFILES || "C:\\Program Files", env["PROGRAMFILES(X86)"] || "C:\\Program Files (x86)", env.LOCALAPPDATA].filter(Boolean);
    const browsers = [
      "Google\\Chrome\\Application\\chrome.exe",
      "Microsoft\\Edge\\Application\\msedge.exe",
      "BraveSoftware\\Brave-Browser\\Application\\brave.exe",
      "Chromium\\Application\\chrome.exe"
    ];
    return browsers.flatMap((browser) => roots.map((root) => path.win32.join(root, browser)));
  }

  const roots = ["/usr/bin", "/usr/local/bin", "/snap/bin", path.posix.join(home, ".local", "bin")];
  const browsers = ["google-chrome", "google-chrome-stable", "chromium", "chromium-browser", "microsoft-edge", "microsoft-edge-stable", "brave-browser", "brave-browser-stable", "brave"];
  return browsers.flatMap((browser) => roots.map((root) => path.posix.join(root, browser)));
}

function isExecutableFile(candidate) {
  try {
    fs.accessSync(candidate, fs.constants.X_OK);
    return fs.statSync(candidate).isFile();
  } catch {
    return false;
  }
}

module.exports = { findChromeExecutable, PDF_BROWSER_MISSING, PDF_BROWSER_REQUIRED };
