"use client";

import { useCallback, useRef } from "react";

/**
 * The id of a new record, chosen in the browser at the first attempt. A second attempt sends
 * the same id, so a double press or a lost answer never creates two records.
 */
export function useRecordId(existingId?: string): () => string {
  const id = useRef(existingId);
  return useCallback(() => (id.current ??= crypto.randomUUID()), []);
}
