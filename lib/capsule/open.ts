/** A sealed capsule can be read in the app once its date has arrived. */
export const isOpen = (c: { status: string; delivery_at: string }) => c.status !== "draft" && Date.parse(c.delivery_at) <= Date.now();
