const fs = require("fs");

const owner = "alihasanato";
const repo = "new-iqra-hr";
const packageJson = JSON.parse(fs.readFileSync("package.json", "utf8"));
const version = packageJson.version;
const tag = `v${version}`;
const token = process.env.GH_TOKEN || process.env.GITHUB_TOKEN;

if (!token) {
  console.error("GH_TOKEN or GITHUB_TOKEN is required before publishing.");
  process.exit(1);
}

const headers = {
  Accept: "application/vnd.github+json",
  Authorization: `Bearer ${token}`,
  "X-GitHub-Api-Version": "2022-11-28",
};

async function request(path, options = {}) {
  const response = await fetch(`https://api.github.com${path}`, {
    ...options,
    headers: { ...headers, ...options.headers },
  });

  if (!response.ok) {
    const body = await response.text();
    throw new Error(`GitHub API ${response.status}: ${body}`);
  }

  return response.status === 204 ? null : response.json();
}

async function main() {
  try {
    await request(`/repos/${owner}/${repo}/releases/tags/${tag}`);
    console.log(`GitHub release ${tag} already exists.`);
  } catch (error) {
    if (!error.message.startsWith("GitHub API 404:")) {
      throw error;
    }

    await request(`/repos/${owner}/${repo}/releases`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tag_name: tag,
        target_commitish: "main",
        name: version,
        draft: false,
        prerelease: false,
      }),
    });
    console.log(`Created GitHub release ${tag}.`);
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exit(1);
});
