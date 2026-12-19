import { clearSessionToken } from "../src/api-client.js";
import { config } from "../src/config.js";

const removed = await clearSessionToken();
if (removed) {
  console.log(`Removed local session file: ${config.sessionFile}`);
} else {
  console.log("No local session file found.");
}
