import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type StationType = "formula" | "gt" | "motogp";

export const STATION_META: Record<
  StationType,
  { label: string; short: string; count: number; emoji: string }
> = {
  formula: { label: "פורמולה", short: "F1", count: 3, emoji: "🏎️" },
  gt: { label: "GT", short: "GT", count: 3, emoji: "🚗" },
  motogp: { label: "MotoGP", short: "MOTO", count: 2, emoji: "🏍️" },
};

export interface CartItem {
  id: string; // `${date}_${time}_${stationType}`
  date: string; // YYYY-MM-DD
  time: string; // HH:MM
  stationType: StationType;
  price: number;
}

interface CartContextValue {
  items: CartItem[];
  add: (item: CartItem) => void;
  remove: (id: string) => void;
  clear: () => void;
  total: number;
  has: (id: string) => boolean;
}

const CartContext = createContext<CartContextValue | undefined>(undefined);
const STORAGE_KEY = "drs_cart_v2";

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

  const add = (item: CartItem) =>
    setItems((cur) => (cur.some((i) => i.id === item.id) ? cur : [...cur, item]));
  const remove = (id: string) => setItems((cur) => cur.filter((i) => i.id !== id));
  const clear = () => setItems([]);
  const has = (id: string) => items.some((i) => i.id === id);
  const total = items.reduce((s, i) => s + i.price, 0);

  return (
    <CartContext.Provider value={{ items, add, remove, clear, total, has }}>
      {children}
    </CartContext.Provider>
  );
};

export const useCart = () => {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be inside CartProvider");
  return ctx;
};
