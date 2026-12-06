import { after } from 'next/server';
import { handleMuhuratWisdomRequest } from '@core/server/routes/muhurat';

export async function POST(request: Request): Promise<Response> {
  // after() keeps the result save running once the response is sent (serverless would freeze it).
  return handleMuhuratWisdomRequest(request, { defer: (work) => after(work) });
}
