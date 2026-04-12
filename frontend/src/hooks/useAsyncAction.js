import { useState, useCallback } from "react";

export default function useAsyncAction() {
  const [loading, setLoading] = useState(false);
  const [ok,      setOk]      = useState("");
  const [error,   setError]   = useState("");

  const run = useCallback(async (fn, successMsg) => {
    setLoading(true);
    setOk("");
    setError("");
    try {
      const data = await fn();
      if (data?.status === false) throw new Error(data?.message || "Operazione fallita");
      if (successMsg) setOk(typeof successMsg === "function" ? successMsg(data) : successMsg);
      return data;
    } catch (err) {
      setError(err?.response?.data?.message || err.message || "Errore");
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  return { loading, ok, error, run };
}
