// IndexNow submission (https://www.indexnow.org/documentation), run by hand only.
// Never called by the build, a deployment or the app; it refuses to run on Vercel or CI.
//
//   npm run indexnow -- /projects/personal-portfolio      dry run: checks and prints the request
//   npm run indexnow -- --all                             dry run for every sitemap URL
//   npm run indexnow -- --submit /projects/personal-portfolio
//
// Options: --site <url> (default: INDEXNOW_SITE_URL, NEXT_PUBLIC_SITE_URL, then the
// production address). Before anything is sent, the script checks that the key file
// (public/<key>.txt) is live on the site and that every URL is in the live sitemap.
// In Git Bash, write paths without the leading slash (projects/personal-portfolio) or set
// MSYS_NO_PATHCONV=1, because Git Bash turns /projects/... into a Windows path.
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ENDPOINT = "https://api.indexnow.org/indexnow";
const DEFAULT_SITE = "https://faizanalidevx.vercel.app";
const MAX_URLS = 10000; // the protocol's limit per request
const TIMEOUT_MS = 15000;
const PUBLIC_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), "..", "public");

const STATUS = {
  200: "OK: the URLs were submitted.",
  202: "Accepted: the URLs were received; the key is still being validated.",
  400: "Bad request: invalid format.",
  403: "Forbidden: the key is not valid (key file missing or not matching).",
  422: "Unprocessable: a URL does not belong to the host, or the key does not match.",
  429: "Too many requests: wait before submitting again.",
};

// Errors end the run with exit code 1. The script sets process.exitCode instead of calling
// process.exit(), which Node.js on Windows can abort on while sockets are still closing.
class IndexNowError extends Error {}
function fail(message) {
  throw new IndexNowError(message);
}

// The key is the name and the whole content of the one key file in public/.
function readKey() {
  const keys = readdirSync(PUBLIC_DIR)
    .filter((name) => /^[a-f0-9]{32}\.txt$/.test(name))
    .map((name) => ({ name, key: name.slice(0, -4) }))
    .filter(({ name, key }) => readFileSync(path.join(PUBLIC_DIR, name), "utf8") === key);
  if (keys.length !== 1) fail(`expected exactly one key file in public/, found ${keys.length}.`);
  return keys[0].key;
}

async function get(url) {
  const response = await fetch(url, {
    redirect: "manual",
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  return { status: response.status, text: await response.text() };
}

async function main() {
  const args = process.argv.slice(2);
  const submit = args.includes("--submit");
  const all = args.includes("--all");
  const siteIndex = args.indexOf("--site");
  const siteArg = siteIndex >= 0 ? args[siteIndex + 1] : undefined;
  const paths = args.filter(
    (arg, i) => !arg.startsWith("--") && (siteIndex < 0 || i !== siteIndex + 1),
  );

  if (process.env.VERCEL || process.env.CI)
    fail("refusing to run on Vercel or CI; submissions are manual only.");
  if (all === paths.length > 0) fail("pass either --all or one or more paths, such as /about.");

  const site = new URL(
    siteArg || process.env.INDEXNOW_SITE_URL || process.env.NEXT_PUBLIC_SITE_URL || DEFAULT_SITE,
  );
  const origin = site.origin;
  if (submit && (site.protocol !== "https:" || /^(localhost|127\.)/.test(site.hostname)))
    fail(`refusing to submit for ${origin}; use the public https address.`);

  const key = readKey();
  const keyLocation = `${origin}/${key}.txt`;
  const keyFile = await get(keyLocation);
  if (keyFile.status !== 200 || keyFile.text.trim() !== key)
    fail(`${keyLocation} answered ${keyFile.status} without the key. Deploy the key file first.`);

  const sitemap = await get(`${origin}/sitemap.xml`);
  if (sitemap.status !== 200) fail(`${origin}/sitemap.xml answered ${sitemap.status}.`);
  const listed = [...sitemap.text.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1].trim());
  const normalise = (url) => url.replace(/\/+$/, "");

  // Only URLs from the live sitemap, spelled exactly as it lists them.
  const urlList = all
    ? listed
    : [
        ...new Set(
          paths.map((p) => {
            const url = normalise(new URL(p, `${origin}/`).href);
            const loc = listed.find((l) => normalise(l) === url);
            if (!loc) fail(`${url} is not in the sitemap.`);
            return loc;
          }),
        ),
      ];
  if (urlList.length === 0 || urlList.length > MAX_URLS)
    fail(`invalid URL count ${urlList.length}.`);

  console.log(`Key file: ${keyLocation} (verified)`);
  console.log(`URLs (${urlList.length}):\n  ${urlList.join("\n  ")}`);
  if (!submit) {
    console.log(`\nDry run: nothing was sent. Add --submit to send this to ${ENDPOINT}.`);
    return;
  }

  const response = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: site.host, key, keyLocation, urlList }),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  await response.text();
  console.log(`\n${response.status} ${STATUS[response.status] || response.statusText}`);
  if (response.status !== 200 && response.status !== 202) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error instanceof IndexNowError ? `IndexNow: ${error.message}` : error);
  process.exitCode = 1;
});
