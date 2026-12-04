import type { CubeKind, Method } from "./cube/kind";

export type Child = { id: string; name: string; avatar: string; birthYear?: number };

export type Store = {
  listChildren(): Child[];
  addChild(name: string, avatar: string, birthYear?: number): Child;
  /** Only the keys present in `patch` change; `birthYear: undefined` clears the year. */
  updateChild(id: string, patch: Partial<Pick<Child, "name" | "avatar" | "birthYear">>): void;
  removeChild(id: string): void;
  isLearned(childId: string, caseKey: string): boolean;
  toggleLearned(childId: string, caseKey: string): boolean;
  countLearned(childId: string, caseKeys: string[]): number;
  soundOn(): boolean;
  setSoundOn(on: boolean): void;
  /** Show the hidden faces (back, left, bottom) floating next to the big cube. */
  mirrorOn(): boolean;
  setMirrorOn(on: boolean): void;
  /** 💡 on the case page: mark the pieces worth following (off until turned on). */
  hintOn(): boolean;
  setHintOn(on: boolean): void;
  /** The cube this person used last (3×3 until they pick the 2×2). */
  lastCube(childId: string): CubeKind;
  setLastCube(childId: string, cube: CubeKind): void;
  /** The 3×3 method this person used last (basic until they pick CFOP dễ). */
  lastMethod(childId: string): Method;
  setLastMethod(childId: string, method: Method): void;
};

type Data = {
  children: Child[];
  learned: Record<string, string[]>;
  settings?: { sound?: boolean; mirror?: boolean; hint?: boolean };
  lastCube?: Record<string, CubeKind>;
  lastMethod?: Record<string, Method>;
};

const KEY = "cube-coach:v1";

function load(storage: Storage | null): Data {
  try {
    const raw = storage?.getItem(KEY);
    if (raw) {
      const d = JSON.parse(raw) as Data;
      if (Array.isArray(d.children) && d.learned && typeof d.learned === "object") return d;
    }
  } catch {
    // unreadable or corrupt: start fresh
  }
  return { children: [], learned: {} };
}

export function createStore(storage: Storage | null): Store {
  const data = load(storage);
  const save = () => {
    try {
      storage?.setItem(KEY, JSON.stringify(data));
    } catch {
      // storage blocked or full: keep in memory only
    }
  };
  const learnedOf = (childId: string) => (data.learned[childId] ??= []);

  return {
    listChildren: () => data.children.map((c) => ({ ...c })),
    addChild(name, avatar, birthYear) {
      const id = Date.now().toString(36) + Math.random().toString(36).slice(2, 6);
      const child: Child = birthYear ? { id, name, avatar, birthYear } : { id, name, avatar };
      data.children.push(child);
      save();
      return { ...child };
    },
    updateChild(id, patch) {
      const c = data.children.find((k) => k.id === id);
      if (!c) return;
      if (patch.name !== undefined) c.name = patch.name;
      if (patch.avatar !== undefined) c.avatar = patch.avatar;
      if ("birthYear" in patch) {
        if (patch.birthYear) c.birthYear = patch.birthYear;
        else delete c.birthYear;
      }
      save();
    },
    removeChild(id) {
      data.children = data.children.filter((c) => c.id !== id);
      delete data.learned[id];
      if (data.lastCube) delete data.lastCube[id];
      if (data.lastMethod) delete data.lastMethod[id];
      save();
    },
    isLearned: (childId, caseKey) => (data.learned[childId] ?? []).includes(caseKey),
    toggleLearned(childId, caseKey) {
      const list = learnedOf(childId);
      const i = list.indexOf(caseKey);
      if (i >= 0) list.splice(i, 1);
      else list.push(caseKey);
      save();
      return i < 0;
    },
    soundOn: () => data.settings?.sound !== false,
    setSoundOn(on) {
      data.settings = { ...data.settings, sound: on };
      save();
    },
    mirrorOn: () => data.settings?.mirror !== false,
    setMirrorOn(on) {
      data.settings = { ...data.settings, mirror: on };
      save();
    },
    hintOn: () => data.settings?.hint === true,
    setHintOn(on) {
      data.settings = { ...data.settings, hint: on };
      save();
    },
    lastCube: (childId) => (data.lastCube?.[childId] === "2x2" ? "2x2" : "3x3"),
    setLastCube(childId, cube) {
      data.lastCube = { ...data.lastCube, [childId]: cube };
      save();
    },
    lastMethod: (childId) => {
      const m = data.lastMethod?.[childId];
      return m === "cfop2" || m === "cfop" ? m : "basic";
    },
    setLastMethod(childId, method) {
      data.lastMethod = { ...data.lastMethod, [childId]: method };
      save();
    },
    countLearned: (childId, caseKeys) => caseKeys.filter((k) => (data.learned[childId] ?? []).includes(k)).length,
  };
}

export function defaultStore(): Store {
  let storage: Storage | null = null;
  try {
    storage = window.localStorage;
  } catch {
    storage = null;
  }
  return createStore(storage);
}
