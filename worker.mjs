import openNextHandler from "./.open-next/worker.js";

const worker = {
  fetch: openNextHandler.fetch,

  /**
   * Cloudflare Cron Trigger handler (08:00 and 14:00 UTC = Africa/Abidjan).
   * Invokes the internal authenticated follow-ups cron route.
   */
  async scheduled(_controller, env, ctx) {
    const baseUrl = env.BETTER_AUTH_URL || "https://halden.internal";
    const cronSecret = env.CRON_SECRET;
    if (!cronSecret) return;

    const request = new Request(`${baseUrl}/api/cron/follow-ups`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${cronSecret}`,
      },
    });

    ctx.waitUntil(
      openNextHandler.fetch(request, env, ctx).then(async (response) => {
        if (!response.ok) {
          console.error("Follow-ups cron failed:", response.status);
        }
      }),
    );
  },
};

export default worker;
