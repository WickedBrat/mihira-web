import { handleRevenueCatWebhook } from '@core/server/routes/revenuecatWebhook';

// node:crypto (timing-safe compare of the Authorization header) needs the Node.js runtime.
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request): Promise<Response> {
  return handleRevenueCatWebhook(request);
}
