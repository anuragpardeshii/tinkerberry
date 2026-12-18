import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { api, type Product } from "./types";
type BagLine = { id: string; quantity: number };
type StoreValue = {
  products: Product[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  bag: BagLine[];
  add: (p: Product, n?: number) => void;
  setQuantity: (id: string, n: number) => void;
  clear: () => void;
  bagOpen: boolean;
  setBagOpen: (v: boolean) => void;
  wishlist: string[];
  toggleWish: (id: string) => void;
  compare: string[];
  toggleCompare: (id: string) => void;
  toast: (s: string) => void;
};
const StoreContext = createContext<StoreValue | null>(null);
function read<T>(key: string, fallback: T): T {
  try {
    return JSON.parse(localStorage.getItem(key) || "null") ?? fallback;
  } catch {
    return fallback;
  }
}
export function StoreProvider({ children }: { children: ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  const [bag, setBag] = useState<BagLine[]>(() => {
    const v = read<unknown>("tb-bag", []);
    return Array.isArray(v)
      ? v.filter(
          (x) =>
            x &&
            typeof x.id === "string" &&
            Number.isInteger(x.quantity) &&
            x.quantity > 0 &&
            x.quantity <= 20,
        )
      : [];
  });
  const [wishlist, setWish] = useState<string[]>(() => {
      const v = read<unknown>("tb-wishlist", []);
      return Array.isArray(v) ? v.filter((x) => typeof x === "string") : [];
    }),
    [compare, setCompare] = useState<string[]>([]),
    [bagOpen, setBagOpen] = useState(false),
    [message, setMessage] = useState("");
  async function refresh() {
    try {
      setProducts(await api<Product[]>("/products"));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void refresh();
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("tb-bag", JSON.stringify(bag));
    } catch {}
  }, [bag]);
  useEffect(() => {
    try {
      localStorage.setItem("tb-wishlist", JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);
  useEffect(() => {
    if (!message) return;
    const t = setTimeout(() => setMessage(""), 3500);
    return () => clearTimeout(t);
  }, [message]);
  function add(p: Product, n = 1) {
    if (p.stock < 1) {
      setMessage("This little wonder is currently sold out.");
      return;
    }
    setBag((prev) => {
      const existing = prev.find((x) => x.id === p.id);
      const qty = Math.min((existing?.quantity || 0) + n, p.stock, 20);
      return existing
        ? prev.map((x) => (x.id === p.id ? { ...x, quantity: qty } : x))
        : [...prev, { id: p.id, quantity: qty }];
    });
    setBagOpen(true);
  }
  function setQuantity(id: string, n: number) {
    const p = products.find((x) => x.id === id);
    setBag((prev) =>
      n <= 0
        ? prev.filter((x) => x.id !== id)
        : prev.map((x) =>
            x.id === id
              ? { ...x, quantity: Math.min(n, p?.stock || 20, 20) }
              : x,
          ),
    );
  }
  function toggleWish(id: string) {
    setWish((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  }
  function toggleCompare(id: string) {
    setCompare((prev) => {
      if (prev.includes(id)) return prev.filter((x) => x !== id);
      if (prev.length === 3) {
        setMessage("Compare up to three little wonders at a time.");
        return prev;
      }
      return [...prev, id];
    });
  }
  return (
    <StoreContext.Provider
      value={{
        products,
        loading,
        error,
        refresh,
        bag,
        add,
        setQuantity,
        clear: () => setBag([]),
        bagOpen,
        setBagOpen,
        wishlist,
        toggleWish,
        compare,
        toggleCompare,
        toast: setMessage,
      }}
    >
      {children}
      {message && (
        <div className="toast" role="status">
          {message}
        </div>
      )}
    </StoreContext.Provider>
  );
}
export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("Missing store");
  return ctx;
}
