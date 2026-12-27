const fs = require("fs");
const path = require("path");
require("dotenv").config({ path: path.resolve(".env"), quiet: true });

const serverUrl = process.env.IQRA_SERVER_URL?.trim();
if (!serverUrl) {
  console.error(
    "Set IQRA_SERVER_URL to the organization's HTTPS IQRA HR URL before building the installer.",
  );
  process.exit(1);
}

let parsedUrl;
try {
  parsedUrl = new URL(serverUrl);
} catch {
  console.error("IQRA_SERVER_URL must be a valid absolute URL.");
  process.exit(1);
}

if (
  parsedUrl.protocol !== "https:" ||
  parsedUrl.username ||
  parsedUrl.password ||
  parsedUrl.pathname !== "/" ||
  parsedUrl.search ||
  parsedUrl.hash
) {
  console.error(
    "IQRA_SERVER_URL must be an HTTPS origin without credentials, a path, query, or fragment.",
  );
  process.exit(1);
}

const outputDirectory = path.resolve("app-build");
fs.mkdirSync(outputDirectory, { recursive: true });
fs.writeFileSync(
  path.join(outputDirectory, "desktop-config.json"),
  `${JSON.stringify({ serverUrl: parsedUrl.toString().replace(/\/$/, "") }, null, 2)}\n`,
  { encoding: "utf8", mode: 0o600 },
);
console.log("Prepared desktop installer configuration.");
