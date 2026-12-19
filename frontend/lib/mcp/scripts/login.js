import readline from "node:readline";
import { KravionaBlogApiClient, saveSessionToken } from "../src/api-client.js";
import { config } from "../src/config.js";

const promptLine = (rl, label) =>
  new Promise((resolve) => rl.question(label, (answer) => resolve(answer.trim())));

const promptHidden = (label) =>
  new Promise((resolve) => {
    process.stdout.write(label);
    const stdin = process.stdin;
    const wasRaw = stdin.isRaw;
    if (stdin.isTTY) stdin.setRawMode(true);
    stdin.resume();
    let value = "";
    const onData = (chunk) => {
      const char = chunk.toString("utf8");
      if (char === "\r" || char === "\n" || char === "\u0004") {
        if (stdin.isTTY) stdin.setRawMode(Boolean(wasRaw));
        stdin.pause();
        stdin.removeListener("data", onData);
        process.stdout.write("\n");
        resolve(value);
        return;
      }
      if (char === "\u0003") {
        process.stdout.write("\n");
        process.exit(1);
      }
      if (char === "\u007f" || char === "\b") {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.on("data", onData);
  });

async function main() {
  let identifier = config.identifier;
  let password = config.password;

  if (!identifier || !password) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      if (!identifier) {
        identifier = await promptLine(rl, "Super-admin email / username / phone: ");
      }
    } finally {
      rl.close();
    }
    if (!password) {
      password = await promptHidden("Password: ");
    }
  }

  if (!identifier || !password) {
    console.error("Both identifier and password are required.");
    process.exit(1);
  }

  const client = new KravionaBlogApiClient();
  const accessToken = await client.loginWithCredentials(identifier, password);
  await saveSessionToken(accessToken, { identifier });

  client.cachedToken = accessToken;
  const me = await client.whoami().catch(() => null);
  const user = me?.user || me?.data || me;

  console.log("Logged in to Kraviona Blog MCP successfully.");
  console.log(`API: ${config.apiBaseUrl}`);
  if (user?.email) {
    console.log(`Account: ${user.name || user.username} <${user.email}> (${user.role || "super_admin"})`);
  }
  console.log(`Session saved to: ${config.sessionFile}`);
}

main().catch((error) => {
  console.error("Login failed:", error.message);
  process.exit(1);
});
