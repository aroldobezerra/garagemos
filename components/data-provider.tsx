"use client";

import { createContext, useCallback, useContext, useEffect, useState } from "react";
import { apiDataStore } from "@/lib/api-data";
import { dataStore } from "@/lib/fake-data";
import type { DataStore, Session } from "@/lib/types";

interface DataContextValue {
  store: DataStore;
  session: Session | null;
  ready: boolean;
  revision: number;
  setSession: (session: Session | null) => void;
  refresh: () => void;
}

const DataContext = createContext<DataContextValue | null>(null);

const store: DataStore = process.env.NEXT_PUBLIC_USE_API === "true" ? apiDataStore : dataStore;

export function DataProvider({ children }: { children: React.ReactNode }) {
  const [session, setSession] = useState<Session | null>(null);
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);

  useEffect(() => {
    let active = true;
    store.getSession().then((value) => {
      if (active) {
        setSession(value);
        setReady(true);
      }
    });
    return () => {
      active = false;
    };
  }, [revision]);

  const refresh = useCallback(() => setRevision((value) => value + 1), []);

  return (
    <DataContext.Provider value={{ store, session, ready, revision, setSession, refresh }}>
      {children}
    </DataContext.Provider>
  );
}

export function useData(): DataContextValue {
  const value = useContext(DataContext);
  if (!value) throw new Error("useData precisa estar dentro de DataProvider.");
  return value;
}
