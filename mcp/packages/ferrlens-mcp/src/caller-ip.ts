import { AsyncLocalStorage } from 'node:async_hooks';
import type { McpServer } from '@ferrlabs/mcp-core';

interface Extra {
  requestInfo?: { headers: Record<string, string | string[] | undefined> };
}

type Handler = (...args: unknown[]) => unknown;

const storage = new AsyncLocalStorage<string>();

export function callerIp(): string | undefined {
  return storage.getStore();
}

export function trackingCallerIp(server: McpServer): McpServer {
  const tool = server.tool.bind(server) as (...args: unknown[]) => unknown;

  return {
    tool: (...definition: unknown[]) => {
      const handler = definition.at(-1) as Handler;
      return tool(...definition.slice(0, -1), (...args: unknown[]) => {
        const ip = (args.at(-1) as Extra | undefined)?.requestInfo?.headers['x-real-ip'];
        return typeof ip === 'string' ? storage.run(ip, () => handler(...args)) : handler(...args);
      });
    },
  } as unknown as McpServer;
}
