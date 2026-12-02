// Observes Ask Aksha's Claude calls without touching the pipeline.
//
// generateScriptureGuide() calls claudeChat(), which returns text only. To measure its
// token usage, and to run it on --model, the bench wraps global fetch once. Inside an
// observe() scope, requests to the Messages API get the scope's model and their usage is
// added to the scope. Outside a scope, fetch is untouched. Nothing here logs or stores
// request headers.

import { AsyncLocalStorage } from 'node:async_hooks';
import type { Usage } from './types';
import { emptyUsage } from './types';

interface Scope {
  model?: string;
  usage: Usage;
  servedBy: string[];
}

const scopes = new AsyncLocalStorage<Scope>();
const MESSAGES_URL = 'https://api.anthropic.com/v1/messages';
let installed = false;

function urlOf(input: Parameters<typeof fetch>[0]): string {
  if (typeof input === 'string') return input;
  if (input instanceof URL) return input.href;
  return input.url;
}

export function installFetchObserver(): void {
  if (installed) return;
  installed = true;
  const original = globalThis.fetch;
  globalThis.fetch = async (input, init) => {
    const scope = scopes.getStore();
    if (!scope || !urlOf(input).startsWith(MESSAGES_URL)) return original(input, init);

    let body = init?.body;
    if (scope.model && typeof body === 'string') {
      const parsed = JSON.parse(body) as Record<string, unknown>;
      parsed.model = scope.model;
      body = JSON.stringify(parsed);
    }
    const res = await original(input, { ...init, body });
    scope.usage.calls += 1;
    if (res.ok) {
      try {
        const data = await res.clone().json() as { model?: string; usage?: { input_tokens?: number; output_tokens?: number } };
        scope.usage.input_tokens += data.usage?.input_tokens ?? 0;
        scope.usage.output_tokens += data.usage?.output_tokens ?? 0;
        if (data.model) scope.servedBy.push(data.model);
      } catch {
        // streaming or non-JSON body: count the call, skip usage
      }
    }
    return res;
  };
}

/** Runs fn with every Messages API call inside it routed to `model` and metered. */
export async function observe<T>(model: string | undefined, fn: () => Promise<T>): Promise<{ result: T; usage: Usage; servedBy: string[] }> {
  const scope: Scope = { model, usage: emptyUsage(), servedBy: [] };
  const result = await scopes.run(scope, fn);
  return { result, usage: scope.usage, servedBy: scope.servedBy };
}
