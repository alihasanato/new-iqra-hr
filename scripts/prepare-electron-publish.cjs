const fs = require("fs");
const path = require("path");
const { spawnSync } = require("child_process");

const releaseDir = path.resolve("release");
const unpackedDir = path.join(releaseDir, "win-unpacked");
const tempDir = `${unpackedDir}.tmp`;

function findLockedProcesses() {
  if (process.platform !== "win32") return [];

  const escapedDir = unpackedDir.replace(/'/g, "''");
  const result = spawnSync(
    "powershell.exe",
    [
      "-NoProfile",
      "-NonInteractive",
      "-Command",
      `$prefix = '${escapedDir}\\'; Get-CimInstance Win32_Process | Where-Object { $_.ExecutablePath -and $_.ExecutablePath.StartsWith($prefix, [System.StringComparison]::OrdinalIgnoreCase) } | Select-Object -ExpandProperty ProcessId`,
    ],
    { encoding: "utf8", windowsHide: true },
  );

  if (result.status !== 0) return [];
  return result.stdout
    .split(/\r?\n/)
    .map((line) => Number(line.trim()))
    .filter((pid) => Number.isInteger(pid) && pid > 0);
}

function stopProcesses(pids) {
  for (const pid of pids) {
    spawnSync(
      "powershell.exe",
      [
        "-NoProfile",
        "-NonInteractive",
        "-Command",
        `Stop-Process -Id ${pid} -Force -ErrorAction SilentlyContinue`,
      ],
      { windowsHide: true },
    );
  }
}

function removeDirectory(directory) {
  if (!fs.existsSync(directory)) return;
  fs.rmSync(directory, { recursive: true, force: true, maxRetries: 5, retryDelay: 500 });
}

const lockedPids = findLockedProcesses();
if (lockedPids.length > 0) {
  console.log(`Closing ${lockedPids.length} process(es) using release/win-unpacked...`);
  stopProcesses(lockedPids);
}

for (let attempt = 1; attempt <= 10; attempt += 1) {
  try {
    removeDirectory(tempDir);
    removeDirectory(unpackedDir);
    console.log("Prepared the release output directory.");
    process.exit(0);
  } catch (error) {
    if (attempt === 10) {
      console.error(
        "Could not prepare release/win-unpacked. Close the IQRA HR app, antivirus/indexing tools, and File Explorer windows that may have this folder open.",
      );
      console.error(error instanceof Error ? error.message : String(error));
      process.exit(1);
    }
    Atomics.wait(new Int32Array(new SharedArrayBuffer(4)), 0, 0, 500);
  }
}
