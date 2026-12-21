/** Share / copy-link helpers (shared with LineGage). */

function isXHost(hostname: string): boolean {
  const h = hostname.split(":")[0]?.trim().toLowerCase() ?? "";
  return h === "x.com" || h.endsWith(".x.com") || h === "twitter.com" || h.endsWith(".twitter.com");
}

/** The public URL of this page, or "" when it is not shareable (e.g. inside an in-app browser login flow). */
export function shareableUrl(): string {
  if (typeof window === "undefined") return "";
  const { protocol, hostname, host, pathname } = window.location;
  if (protocol !== "http:" && protocol !== "https:") return "";
  if (isXHost(hostname) || pathname.includes("/i/flow/login") || pathname.includes("/oauth"))
    return "";
  return `${protocol}//${host}${pathname === "/" ? "" : pathname}`;
}

export function isAbortError(err: unknown): boolean {
  return !!(
    err &&
    typeof err === "object" &&
    "name" in err &&
    (err as { name: string }).name === "AbortError"
  );
}

/** Legacy clipboard fallback for browsers without navigator.clipboard. */
export function legacyCopy(text: string): boolean {
  const ta = document.createElement("textarea");
  ta.value = text;
  ta.setAttribute("readonly", "");
  ta.style.position = "fixed";
  ta.style.left = "-9999px";
  ta.style.top = "0";
  ta.style.opacity = "0";
  document.body.appendChild(ta);
  try {
    ta.focus();
    ta.select();
    ta.setSelectionRange(0, text.length);
    return document.execCommand("copy");
  } catch {
    return false;
  } finally {
    ta.remove();
  }
}

export type SharePayload = {
  /** What goes to navigator.share. */
  data: { title: string; text?: string; url: string };
  /** What goes on the clipboard when the share sheet is unavailable. */
  copyText: string;
};

/** Build the share-sheet data and the clipboard fallback for the app link plus an optional result summary. */
export function sharePayload(title: string, url: string, summary?: string | null): SharePayload {
  const text = summary?.trim() || undefined;
  return {
    data: text ? { title, text, url } : { title, url },
    copyText: text ? `${text}\n\n${url}` : url,
  };
}

/**
 * Open the native share sheet (app link plus the current result summary, if any),
 * falling back to copying it. Returns a status message to show, or null when nothing needs to be shown.
 */
export async function shareLink(title: string, summary?: string | null): Promise<string | null> {
  const url = shareableUrl();
  if (!url) return "Copy the address from the browser bar — that's the link to send.";
  const { data, copyText } = sharePayload(title, url, summary);
  if (typeof navigator.share === "function") {
    try {
      await navigator.share(data);
      return null;
    } catch (err) {
      if (isAbortError(err)) return null;
    }
  }
  let copied = false;
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(copyText);
      copied = true;
    }
  } catch {
    copied = false;
  }
  copied ||= legacyCopy(copyText);
  if (copied) return data.text ? `Link and result copied: ${url}` : `Link copied: ${url}`;
  return `Copy this link: ${url}`;
}
