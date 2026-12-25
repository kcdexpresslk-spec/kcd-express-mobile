import { createClient } from "@base44/sdk";
import { BASE44_APP_ID, BASE44_WEB_URL } from "@/config/storefront";

// Public read client. Orders still go through the authenticated client in src/lib/base44.ts.
export const base44Public = createClient({
  appId: BASE44_APP_ID,
  appBaseUrl: BASE44_WEB_URL,
});
