/** Shared response helpers for the RTK Query endpoint files. */

/** Backend wraps payloads as { data, meta } - return just the payload. */
export const unwrap = (r) => r?.data ?? r;

/** List responses -> { items, meta } (supports both `data: []` and `data: { items: [] }`). */
export const listOf = (r) => ({
  items: Array.isArray(r?.data) ? r.data : Array.isArray(r?.data?.items) ? r.data.items : [],
  meta: r?.meta || {},
});
