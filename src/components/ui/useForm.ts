"use client";

import { useEffect, useState } from "react";
import { prepareTicket, RequestError, sendForm } from "@/lib/client";

/** Sending state shared by the wish, reply and report forms. */
export function useForm() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => { prepareTicket(); }, []);

  async function submit<T>(url: string, body: object): Promise<T | null> {
    setBusy(true);
    setError(null);
    try {
      return await sendForm<T>(url, body);
    } catch (e) {
      setError(e instanceof RequestError ? e.message : "Something went quiet at our end. Please try again.");
      return null;
    } finally {
      setBusy(false);
    }
  }
  return { busy, error, setError, submit };
}
