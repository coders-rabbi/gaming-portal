/**
 * Tells the server this visitor is on the site, so the admin dashboard can
 * count live users. Server side: kiduland-server module presence.
 */
import { api } from "@/lib/api/client";

const VISITOR_ID_KEY = "kiduland_visitor_id_v1";

/** A random id for this browser, kept in localStorage. Holds nothing personal. */
export function visitorId(): string {
  let id = window.localStorage.getItem(VISITOR_ID_KEY);
  if (!id) {
    id = crypto.randomUUID();
    window.localStorage.setItem(VISITOR_ID_KEY, id);
  }
  return id;
}

export const presenceService = {
  ping: (): Promise<unknown> => api.post("/presence/ping", { visitorId: visitorId() }),
};
