export interface SocketLike {
  send(data: string): void;
  close(): void;
}

export interface SocketHandlers {
  onOpen?: () => void;
  onMessage?: (data: string) => void;
  onClose?: () => void;
}

type Connect = (url: string, handlers: SocketHandlers) => SocketLike;

export function connectSocket(url: string, handlers: SocketHandlers, connect: Connect): SocketLike {
  return connect(url, handlers);
}

export interface RequestOptions {
  url: string;
  method?: "GET" | "POST" | "PUT";
  token?: string;
  body?: unknown;
}

export async function requestJson<T>(opts: RequestOptions, fetchImpl: typeof fetch = fetch): Promise<T> {
  const res = await fetchImpl(opts.url, {
    method: opts.method ?? "GET",
    headers: {
      "Content-Type": "application/json",
      ...(opts.token ? { Authorization: `Bearer ${opts.token}` } : {}),
    },
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  if (!res.ok) {
    throw new Error(`request failed: ${res.status}`);
  }
  return (await res.json()) as T;
}
