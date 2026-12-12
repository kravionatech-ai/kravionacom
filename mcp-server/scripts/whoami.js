import { KravionaBlogApiClient } from "../src/api-client.js";
import { config } from "../src/config.js";

async function main() {
  const client = new KravionaBlogApiClient();
  const res = await client.whoami();
  const user = res?.user || res?.data || res;
  console.log(
    JSON.stringify(
      {
        apiBaseUrl: config.apiBaseUrl,
        authenticated: true,
        user: {
          id: user?._id || user?.id,
          name: user?.name,
          email: user?.email,
          username: user?.username,
          role: user?.role,
        },
      },
      null,
      2,
    ),
  );
}

main().catch((error) => {
  console.error("Not authenticated:", error.message);
  process.exit(1);
});
