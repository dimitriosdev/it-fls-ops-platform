"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  useTransition,
} from "react";
import type { ReactNode } from "react";
import { useFormStatus } from "react-dom";
import { useRouter } from "next/navigation";
import { startTicketPolling, type TicketPollStatus } from "@/src/lib/ticket-polling";

const SubmissionContext = createContext<((id: symbol, pending: boolean) => void) | null>(
  null,
);
const submittingEvent = Symbol("ticket-submit-event");

export function TicketSubmissionStatus() {
  const { pending } = useFormStatus();
  const report = useContext(SubmissionContext);
  const id = useRef(Symbol("ticket-submission"));
  useEffect(() => {
    report?.(id.current, pending);
  }, [pending, report]);
  useEffect(() => {
    const key = id.current;
    return () => report?.(key, false);
  }, [report]);
  return null;
}

export default function TicketLiveUpdates({
  revision,
  staff,
  lang,
  newCount,
  detail = false,
  children,
}: {
  revision: string;
  staff: boolean;
  lang: "de" | "en";
  newCount?: number;
  detail?: boolean;
  children: ReactNode;
}) {
  const router = useRouter();
  const [refreshing, startTransition] = useTransition();
  const [status, setStatus] = useState<TicketPollStatus>("ok");
  const root = useRef<HTMLDivElement>(null);
  const displayed = useRef(revision);
  const pendingRevision = useRef<string | null>(null);
  const submitting = useRef(new Set<symbol>());
  const initialSelections = useRef(new WeakMap<HTMLSelectElement, string>());
  const dirtySelections = useRef(new Set<HTMLSelectElement>());
  const refreshInFlight = useRef(false);
  const tryRefreshRef = useRef<() => void>(() => {});

  const reportSubmission = useCallback((id: symbol, pending: boolean) => {
    if (pending) {
      submitting.current.delete(submittingEvent);
      submitting.current.add(id);
    } else {
      submitting.current.delete(id);
      tryRefreshRef.current();
    }
  }, []);

  useEffect(() => {
    if (newCount !== undefined) {
      window.dispatchEvent(new CustomEvent("ticket-new-count", { detail: newCount }));
    }
  }, [newCount]);

  useEffect(() => {
    if (displayed.current !== revision) {
      displayed.current = revision;
      pendingRevision.current = null;
      setStatus((current) => (current === "waiting" ? "ok" : current));
    }
  }, [revision]);

  useEffect(() => {
    if (!refreshing) refreshInFlight.current = false;
  }, [refreshing]);

  useEffect(() => {
    function editing() {
      for (const select of dirtySelections.current) {
        if (!select.isConnected) dirtySelections.current.delete(select);
      }
      return (
        detail &&
        (submitting.current.size > 0 ||
          dirtySelections.current.size > 0 ||
          !!root.current?.querySelector("[data-ticket-editor]"))
      );
    }

    function tryRefresh() {
      if (!pendingRevision.current || document.visibilityState !== "visible") return;
      if (editing()) {
        setStatus("waiting");
        return;
      }
      if (refreshInFlight.current) return;
      refreshInFlight.current = true;
      setStatus("ok");
      startTransition(() => router.refresh());
    }
    tryRefreshRef.current = tryRefresh;

    const polling = startTicketPolling({
      staff,
      visible: () => document.visibilityState === "visible",
      online: () => navigator.onLine,
      displayed: () => displayed.current,
      changed: (value) => {
        pendingRevision.current = value;
        tryRefresh();
      },
      unchanged: () => {
        pendingRevision.current = null;
      },
      status: setStatus,
      request: (signal) => fetch("/api/ticket-revision", { cache: "no-store", signal }),
    });
    function onFocus(event: FocusEvent) {
      const target = event.target;
      if (
        detail &&
        target instanceof HTMLSelectElement &&
        !initialSelections.current.has(target)
      ) {
        initialSelections.current.set(target, target.value);
      }
    }
    function onChange(event: Event) {
      const target = event.target;
      if (
        detail &&
        target instanceof HTMLSelectElement &&
        !target.hasAttribute("data-ticket-editor")
      ) {
        if (target.value === initialSelections.current.get(target))
          dirtySelections.current.delete(target);
        else dirtySelections.current.add(target);
        tryRefresh();
      }
    }
    const observer = new MutationObserver(tryRefresh);
    if (detail && root.current)
      observer.observe(root.current, { childList: true, subtree: true });
    document.addEventListener("visibilitychange", polling.visibilityChanged);
    window.addEventListener("online", polling.online);
    window.addEventListener("offline", polling.offline);
    root.current?.addEventListener("focusin", onFocus);
    root.current?.addEventListener("change", onChange);
    const element = root.current;
    return () => {
      polling.stop();
      observer.disconnect();
      document.removeEventListener("visibilitychange", polling.visibilityChanged);
      window.removeEventListener("online", polling.online);
      window.removeEventListener("offline", polling.offline);
      element?.removeEventListener("focusin", onFocus);
      element?.removeEventListener("change", onChange);
      tryRefreshRef.current = () => {};
    };
  }, [detail, router, staff]);

  const messages = {
    offline:
      lang === "en"
        ? "Offline. Ticket updates will retry when connected."
        : "Offline. Ticket-Aktualisierungen werden nach dem Verbinden erneut versucht.",
    error:
      lang === "en"
        ? "Ticket updates failed. Retrying automatically."
        : "Ticket-Aktualisierung fehlgeschlagen. Ein neuer Versuch erfolgt automatisch.",
    auth:
      lang === "en"
        ? "Your session has expired or access was denied. Sign in again."
        : "Deine Sitzung ist abgelaufen oder der Zugriff wurde verweigert. Bitte erneut anmelden.",
    waiting:
      lang === "en"
        ? "Ticket updates are waiting until you finish editing."
        : "Ticket-Aktualisierungen warten, bis du die Bearbeitung abgeschlossen hast.",
    ok: "",
  };

  return (
    <SubmissionContext.Provider value={reportSubmission}>
      {status !== "ok" && (
        <div className="notice" role="status">
          {messages[status]}
        </div>
      )}
      <div
        ref={root}
        inert={detail && refreshing ? true : undefined}
        onSubmitCapture={() => {
          if (detail) submitting.current.add(submittingEvent);
        }}
      >
        {children}
      </div>
    </SubmissionContext.Provider>
  );
}
