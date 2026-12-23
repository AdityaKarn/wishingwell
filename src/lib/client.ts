/** Browser-side helpers for talking to our own API. */

export class RequestError extends Error {
  constructor(readonly code: string, message: string) { super(message); }
}

export async function send<T>(url: string, body: object): Promise<T> {
  let response: Response;
  try {
    response = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
  } catch {
    throw new RequestError("offline", "We couldn't reach the well. Check your connection and try again.");
  }
  const data = await response.json().catch(() => null);
  if (!response.ok || !data) {
    throw new RequestError(data?.error?.code ?? "server", data?.error?.message ?? "Something went quiet at our end. Please try again.");
  }
  return data as T;
}

const TICKET_LIFE = 5 * 60 * 60_000;
let ticket: Promise<{ value: string; at: number }> | null = null;

/** Call when a form appears, so its ticket is old enough by the time it is sent. */
export function prepareTicket(fresh = false) {
  if (!ticket || fresh) {
    ticket = fetch("/api/ticket").then(async (r) => {
      if (!r.ok) throw new RequestError("server", "Something went quiet at our end. Nothing was sent, so please try again.");
      return { value: (await r.json()).ticket as string, at: Date.now() };
    });
    ticket.catch(() => { ticket = null; });
  }
  return ticket;
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Sends a public form with its ticket, renewing the ticket quietly if it has gone stale. */
export async function sendForm<T>(url: string, body: object): Promise<T> {
  const attempt = async (fresh: boolean) => {
    const current = await prepareTicket(fresh).catch((error) => {
      if (error instanceof RequestError) throw error;
      throw new RequestError("offline", "We couldn't reach the well. Check your connection and try again.");
    });
    const age = Date.now() - current.at;
    if (age < 1_700) await wait(1_700 - age);
    return send<T>(url, { ...body, ticket: current.value });
  };
  const known = await ticket?.catch(() => null);
  try {
    return await attempt(!!known && Date.now() - known.at > TICKET_LIFE);
  } catch (error) {
    if (error instanceof RequestError && error.code === "stale_form") return attempt(true);
    throw error;
  }
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older browsers and pages without clipboard permission.
    const area = document.createElement("textarea");
    area.value = text;
    area.style.cssText = "position:fixed;opacity:0";
    document.body.append(area);
    area.select();
    const copied = document.execCommand("copy");
    area.remove();
    return copied;
  }
}
