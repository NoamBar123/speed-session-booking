import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type StationType = "formula" | "gt" | "motogp" | "flight" | "wheelie";

export const STATION_META: Record<
  StationType,
  { label: string; short: string; count: number; emoji: string; priceOverride?: number }
> = {
  formula: { label: "פורמולה", short: "F1", count: 3, emoji: "🏎️" },
  gt: { label: "GT", short: "GT", count: 3, emoji: "🚗" },
  motogp: { label: "MotoGP", short: "MOTO", count: 2, emoji: "🏍️" },
  flight: { label: "סימולטור טיסה", short: "FLY", count: 2, emoji: "✈️" },
  wheelie: { label: "Wheelie", short: "WHL", count: 1, emoji: "⚡", priceOverride: 80 },
};

export interface CartItem {
  id: string; // unique per line item: `${date}_${time}_${stationType}_${nanoid}`
  slotKey: string; // `${date}_${time}_${stationType}` — groups items in same slot
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  stationType: StationType;
  price: number;
}

interface CartContextValue {
  items: CartItem[];
  /** Add one station for a given slot. Returns the new item or null if no id provided. */
  addOne: (params: { date: string; time: string; stationType: StationType; price: number }) => void;
  /** Remove one station from the given slot (removes the last one added). */
  removeOne: (slotKey: string) => void;
  /** Remove a specific line item by id. */
  remove: (id: string) => void;
  clear: () => void;
  total: number;
  /** Count of items in cart for a given slot. */
  countForSlot: (slotKey: string) => number;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = "drs_cart_v3";

const genId = () =>
  `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;

export const CartProvider = ({ children }: { children: ReactNode }) => {
  const [items, setItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      return raw ? JSON.parse(raw) : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  }, [items]);

  const addOne: CartContextValue["addOne"] = ({ date, time, stationType, price }) => {
    const slotKey = `${date}_${time}_${stationType}`;
    const newItem: CartItem = {
      id: `${slotKey}_${genId()}`,
      slotKey,
      date,
      time,
      stationType,
      price,
    };
    setItems((cur) => [...cur, newItem]);
  };

  const removeOne = (slotKey: string) =>
    setItems((cur) => {
      const idx = cur.map((i) => i.slotKey).lastIndexOf(slotKey);
      if (idx === -1) return cur;
      return [...cur.slice(0, idx), ...cur.slice(idx + 1)];
    });

  const remove = (id: string) => setItems((cur) => cur.filter((i) => i.id !== id));
  const clear = () => setItems([]);
  const countForSlot = (slotKey: string) =>
    items.reduce((n, i) => (i.slotKey === slotKey ? n + 1 : n), 0);
  const total = items.reduce((s, i) => s + i.price, 0);

  return (
    <CartContext.Provider
      value={{ items, addOne, removeOne, remove, clear, total, countForSlot }}
    >
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};
