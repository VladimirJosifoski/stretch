import { useEffect, useState } from "react";

/** useState that survives a reload, stored in this browser only. */
export const usePersistentState = <T,>(key: string, initial: () => T) => {
  const [value, setValue] = useState<T>(() => {
    try {
      const raw = localStorage.getItem(key);
      if (raw) return { ...initial(), ...JSON.parse(raw) } as T;
    } catch {
      /* ignore broken or blocked storage */
    }
    return initial();
  });

  useEffect(() => {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      /* ignore */
    }
  }, [key, value]);

  return [value, setValue] as const;
};
