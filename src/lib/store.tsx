import { createContext, useContext, useMemo, useState, type Dispatch, type ReactNode, type SetStateAction } from "react";

import {
  initialBroadcasts,
  initialLedger,
  initialRegions,
  initialRewards,
  initialRules,
  initialSettings,
  initialUploads,
  initialUsers,
  type Broadcast,
  type LedgerEntry,
  type Region,
  type Reward,
  type ScoopRule,
  type Settings,
  type TeamUser,
  type UploadRecord,
} from "./mock-data";

type Setter<T> = Dispatch<SetStateAction<T>>;

/**
 * In-memory demo store. This is the single seam for a future backend:
 * swap the useState calls for API-backed queries and mutations.
 */
interface Store {
  regions: Region[];
  setRegions: Setter<Region[]>;
  users: TeamUser[];
  setUsers: Setter<TeamUser[]>;
  uploads: UploadRecord[];
  setUploads: Setter<UploadRecord[]>;
  rewards: Reward[];
  setRewards: Setter<Reward[]>;
  rules: ScoopRule[];
  setRules: Setter<ScoopRule[]>;
  broadcasts: Broadcast[];
  setBroadcasts: Setter<Broadcast[]>;
  ledger: LedgerEntry[];
  setLedger: Setter<LedgerEntry[]>;
  settings: Settings;
  setSettings: Setter<Settings>;
}

const StoreContext = createContext<Store | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [regions, setRegions] = useState(initialRegions);
  const [users, setUsers] = useState(initialUsers);
  const [uploads, setUploads] = useState(initialUploads);
  const [rewards, setRewards] = useState(initialRewards);
  const [rules, setRules] = useState(initialRules);
  const [broadcasts, setBroadcasts] = useState(initialBroadcasts);
  const [ledger, setLedger] = useState(initialLedger);
  const [settings, setSettings] = useState(initialSettings);

  const value = useMemo<Store>(
    () => ({
      regions, setRegions, users, setUsers, uploads, setUploads, rewards, setRewards,
      rules, setRules, broadcasts, setBroadcasts, ledger, setLedger, settings, setSettings,
    }),
    [regions, users, uploads, rewards, rules, broadcasts, ledger, settings],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore(): Store {
  const store = useContext(StoreContext);
  if (!store) throw new Error("useStore must be used inside StoreProvider");
  return store;
}
