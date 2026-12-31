export type TicketPollStatus = "ok" | "offline" | "error" | "auth" | "waiting";

type PollOptions = {
  staff: boolean;
  visible: () => boolean;
  online: () => boolean;
  displayed: () => string;
  changed: (revision: string) => void;
  unchanged: () => void;
  status: (status: TicketPollStatus) => void;
  request: (signal: AbortSignal) => Promise<Response>;
};

export function startTicketPolling(options: PollOptions) {
  const interval = options.staff ? 15_000 : 60_000;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let controller: AbortController | undefined;
  let stopped = false;
  let failures = 0;
  let rerun = false;

  function schedule(delay: number) {
    clearTimeout(timer);
    if (!stopped && options.visible()) timer = setTimeout(check, delay);
  }

  async function check() {
    if (stopped || !options.visible()) return;
    if (controller) {
      rerun = true;
      return;
    }
    if (!options.online()) {
      options.status("offline");
      schedule(interval);
      return;
    }
    const request = new AbortController();
    controller = request;
    const timeout = setTimeout(() => request.abort(), 15_000);
    try {
      const response = await options.request(request.signal);
      if (stopped || request.signal.aborted) return;
      if (response.status === 401 || response.status === 403) {
        options.status("auth");
        failures = 0;
      } else {
        if (!response.ok)
          throw new Error(`Ticket revision request failed: ${response.status}`);
        const body: unknown = await response.json();
        if (
          typeof body !== "object" ||
          body === null ||
          !("revision" in body) ||
          typeof body.revision !== "string"
        )
          throw new Error("Invalid ticket revision response");
        if (stopped || request.signal.aborted) return;
        failures = 0;
        options.status("ok");
        if (body.revision !== options.displayed()) options.changed(body.revision);
        else options.unchanged();
      }
    } catch (error) {
      if (!stopped && options.visible()) {
        console.error("Ticket live update check failed", error);
        failures += 1;
        options.status(options.online() ? "error" : "offline");
      }
    } finally {
      clearTimeout(timeout);
      controller = undefined;
      if (!stopped) {
        if (rerun) {
          rerun = false;
          schedule(0);
        } else {
          schedule(Math.min(interval * 2 ** failures, 300_000));
        }
      }
    }
  }

  schedule(interval);
  return {
    visibilityChanged() {
      clearTimeout(timer);
      if (options.visible()) schedule(0);
      else {
        rerun = false;
        controller?.abort();
      }
    },
    online() {
      if (options.visible()) schedule(0);
    },
    offline() {
      controller?.abort();
      options.status("offline");
    },
    stop() {
      stopped = true;
      clearTimeout(timer);
      controller?.abort();
    },
  };
}
