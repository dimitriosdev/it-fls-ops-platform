import assert from "node:assert/strict";
import { setImmediate } from "node:timers/promises";
import { test } from "node:test";
import { startTicketPolling, type TicketPollStatus } from "./ticket-polling";

const flush = () => setImmediate();
const response = (revision: string) => Response.json({ revision });

test("polling waits for the role interval and retries a revision until displayed", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  for (const [staff, interval] of [
    [true, 15_000],
    [false, 60_000],
  ] as const) {
    let displayed = "old";
    let requests = 0;
    const changes: string[] = [];
    const poll = startTicketPolling({
      staff,
      visible: () => true,
      online: () => true,
      displayed: () => displayed,
      changed: (value) => changes.push(value),
      unchanged: () => {},
      status: () => {},
      request: async () => {
        requests++;
        return response("new");
      },
    });
    t.mock.timers.tick(interval - 1);
    assert.equal(requests, 0);
    t.mock.timers.tick(1);
    await flush();
    assert.deepEqual(changes, ["new"]);
    t.mock.timers.tick(interval);
    await flush();
    assert.deepEqual(changes, ["new", "new"]);
    displayed = "new";
    t.mock.timers.tick(interval);
    await flush();
    assert.equal(changes.length, 2);
    poll.stop();
  }
});

test("visibility, reconnect, overlap, and cleanup do not leak requests", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let visible = true;
  let resolve!: (value: Response) => void;
  const signals: AbortSignal[] = [];
  const changes: string[] = [];
  const poll = startTicketPolling({
    staff: true,
    visible: () => visible,
    online: () => true,
    displayed: () => "old",
    changed: (value) => changes.push(value),
    unchanged: () => {},
    status: () => {},
    request: (signal) => {
      signals.push(signal);
      return new Promise<Response>((done) => {
        resolve = done;
      });
    },
  });
  t.mock.timers.tick(15_000);
  poll.online();
  t.mock.timers.tick(0);
  assert.equal(signals.length, 1);
  visible = false;
  poll.visibilityChanged();
  assert.equal(signals[0].aborted, true);
  resolve(response("ignored"));
  await flush();
  assert.deepEqual(changes, []);
  t.mock.timers.tick(120_000);
  assert.equal(signals.length, 1);
  visible = true;
  poll.visibilityChanged();
  t.mock.timers.tick(0);
  assert.equal(signals.length, 2);
  poll.stop();
  assert.equal(signals[1].aborted, true);
  resolve(response("ignored too"));
  await flush();
  t.mock.timers.tick(120_000);
  assert.equal(signals.length, 2);
});

test("authentication failures and transient errors are not treated as revisions", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  const statuses: TicketPollStatus[] = [];
  const changes: string[] = [];
  let calls = 0;
  const poll = startTicketPolling({
    staff: true,
    visible: () => true,
    online: () => true,
    displayed: () => "old",
    changed: (value) => changes.push(value),
    unchanged: () => {},
    status: (status) => statuses.push(status),
    request: async () => {
      calls++;
      if (calls === 1) return new Response(null, { status: 401 });
      if (calls === 2) return new Response(null, { status: 503 });
      return response("new");
    },
  });
  t.mock.timers.tick(15_000);
  await flush();
  assert.deepEqual(statuses, ["auth"]);
  assert.deepEqual(changes, []);
  const originalError = console.error;
  console.error = () => {};
  try {
    t.mock.timers.tick(15_000);
    await flush();
    assert.equal(statuses.at(-1), "error");
    assert.deepEqual(changes, []);
    t.mock.timers.tick(29_999);
    assert.equal(calls, 2);
    t.mock.timers.tick(1);
    await flush();
    assert.deepEqual(changes, ["new"]);
  } finally {
    console.error = originalError;
  }
  poll.stop();
});

test("offline checks wait and reconnect promptly", async (t) => {
  t.mock.timers.enable({ apis: ["setTimeout"] });
  let online = false;
  let calls = 0;
  const statuses: TicketPollStatus[] = [];
  const poll = startTicketPolling({
    staff: false,
    visible: () => true,
    online: () => online,
    displayed: () => "old",
    changed: () => {},
    unchanged: () => {},
    status: (status) => statuses.push(status),
    request: async () => {
      calls++;
      return response("old");
    },
  });
  t.mock.timers.tick(60_000);
  assert.equal(calls, 0);
  assert.deepEqual(statuses, ["offline"]);
  online = true;
  poll.online();
  t.mock.timers.tick(0);
  await flush();
  assert.equal(calls, 1);
  poll.stop();
});
