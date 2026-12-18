import { useEffect, useId, useRef, type ReactNode } from "react";
import { Link } from "react-router-dom";
import {
  Heart,
  Plus,
  Check,
  Scale,
  X,
  Minus,
  ShoppingBag,
  Leaf,
  Sun,
  Package,
  Gift,
} from "lucide-react";
import { useStore } from "../store";
import { money, age, type Product } from "../types";

export function Logo({ small = false }: { small?: boolean }) {
  return (
    <Link
      to="/"
      className={`logo ${small ? "logo-small" : ""}`}
      aria-label="Tinkerberry home"
    >
      <span className="logo-flower">
        <Sun size={small ? 25 : 33} strokeWidth={2.3} />
      </span>
      <span>
        tinkerberry<span className="logo-dot">.</span>
        <small>A LITTLE WORLD OF WONDER</small>
      </span>
    </Link>
  );
}
export function Spark({ className = "" }: { className?: string }) {
  return (
    <span className={`spark ${className}`} aria-hidden="true">
      ✳
    </span>
  );
}
export function Modal({
  title,
  children,
  onClose,
  drawer = false,
}: {
  title: string;
  children: ReactNode;
  onClose: () => void;
  drawer?: boolean;
}) {
  const ref = useRef<HTMLDivElement>(null),
    id = useId();
  const callback = useRef(onClose);
  callback.current = onClose;
  useEffect(() => {
    const previous = document.activeElement as HTMLElement;
    const old = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const el = ref.current;
    el?.querySelector<HTMLElement>(
      "button,input,select,textarea,a[href]",
    )?.focus();
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") callback.current();
      if (e.key === "Tab") {
        const nodes = Array.from(
          el?.querySelectorAll<HTMLElement>(
            'button:not(:disabled),a[href],input:not(:disabled),select,textarea,[tabindex="0"]',
          ) || [],
        ).filter((x) => x.offsetParent !== null);
        const first = nodes[0],
          last = nodes[nodes.length - 1];
        if (!first) {
          e.preventDefault();
          return;
        }
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    document.addEventListener("keydown", handler);
    return () => {
      document.body.style.overflow = old;
      document.removeEventListener("keydown", handler);
      previous?.focus();
    };
  }, []);
  return (
    <div
      className={`modal-backdrop ${drawer ? "drawer-backdrop" : ""}`}
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        ref={ref}
        className={`modal ${drawer ? "drawer" : ""}`}
        role="dialog"
        aria-modal="true"
        aria-labelledby={id}
      >
        <div className="modal-heading">
          <h2 id={id}>{title}</h2>
          <button
            className="icon-button"
            onClick={onClose}
            aria-label="Close dialog"
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
export function ProductCard({ product: p }: { product: Product }) {
  const { add, wishlist, toggleWish, toggleCompare, compare } = useStore();
  return (
    <article className="product-card">
      <div className="product-art" style={{ background: p.color || "#e8eee4" }}>
        <Link to={`/products/${p.slug}`} tabIndex={-1} aria-hidden="true">
          <img src={p.image} alt="" loading="lazy" />
        </Link>
        <span className="product-age">{age(p.ageMin)}</span>
        <button
          className={`wish-button ${wishlist.includes(p.id) ? "is-active" : ""}`}
          aria-label={`${wishlist.includes(p.id) ? "Unsave" : "Save"} ${p.name}`}
          aria-pressed={wishlist.includes(p.id)}
          onClick={() => toggleWish(p.id)}
        >
          <Heart
            size={19}
            fill={wishlist.includes(p.id) ? "currentColor" : "none"}
          />
        </button>
        {p.stock === 0 && (
          <span className="sold-out-tag">Taking a little rest</span>
        )}
      </div>
      <div className="product-meta">
        <span>{p.category}</span>
        <button
          className={`compare-button ${compare.includes(p.id) ? "is-active" : ""}`}
          onClick={() => toggleCompare(p.id)}
          aria-label={`Compare ${p.name}`}
          aria-pressed={compare.includes(p.id)}
        >
          {compare.includes(p.id) ? <Check size={15} /> : <Scale size={15} />}
          <span>Compare</span>
        </button>
      </div>
      <h3>
        <Link to={`/products/${p.slug}`}>{p.name}</Link>
      </h3>
      <p className="product-tagline">{p.tagline}</p>
      <div className="product-bottom">
        <div className="prices">
          <strong>{money(p.price)}</strong>
          {p.mrp > p.price && <del>{money(p.mrp)}</del>}
        </div>
        <button
          className="add-button"
          onClick={() => add(p)}
          disabled={!p.stock}
          aria-label={`Add ${p.name} to bag`}
        >
          <Plus size={16} />
          <span>{p.stock ? "Add to bag" : "Sold out"}</span>
        </button>
      </div>
    </article>
  );
}
export function Quantity({
  value,
  onChange,
  max = 20,
  label = "quantity",
}: {
  value: number;
  onChange: (v: number) => void;
  max?: number;
  label?: string;
}) {
  return (
    <div className="quantity">
      <button
        type="button"
        onClick={() => onChange(value - 1)}
        aria-label={`Decrease ${label}`}
      >
        <Minus size={15} />
      </button>
      <span aria-live="polite">{value}</span>
      <button
        type="button"
        disabled={value >= max}
        onClick={() => onChange(value + 1)}
        aria-label={`Increase ${label}`}
      >
        <Plus size={15} />
      </button>
    </div>
  );
}
export function CartDrawer() {
  const { bag, products, setQuantity, bagOpen, setBagOpen } = useStore();
  if (!bagOpen) return null;
  const lines = bag.map((l) => ({
    ...l,
    product: products.find((p) => p.id === l.id),
  }));
  const subtotal = lines.reduce(
    (s, l) => s + (l.product?.price || 0) * l.quantity,
    0,
  );
  return (
    <Modal
      title={`Your little bag (${bag.reduce((s, l) => s + l.quantity, 0)})`}
      onClose={() => setBagOpen(false)}
      drawer
    >
      {!bag.length ? (
        <Empty
          icon={<ShoppingBag size={40} />}
          title="A little room for wonder"
          text="Your next adventure is waiting on the toy shelf."
          action={
            <Link
              className="button green"
              to="/shop"
              onClick={() => setBagOpen(false)}
            >
              Explore the toy box
            </Link>
          }
        />
      ) : (
        <>
          <div className="shipping-progress">
            <p>
              {subtotal >= 99900
                ? "A little extra joy: delivery is on us."
                : `${money(99900 - subtotal)} away from free delivery`}
            </p>
            <div>
              <span
                style={{ width: `${Math.min((subtotal / 99900) * 100, 100)}%` }}
              />
            </div>
          </div>
          <div className="cart-items">
            {lines.map(({ id, quantity, product: p }) => (
              <div className="cart-item" key={id}>
                <img
                  src={p?.image || "/art/gift.svg"}
                  alt=""
                  style={{ background: p?.color }}
                />
                <div>
                  <h3>{p?.name || "Unavailable product"}</h3>
                  <p>{p ? money(p.price) : "Remove to continue"}</p>
                  <Quantity
                    value={quantity}
                    max={p?.stock || 0}
                    onChange={(v) => setQuantity(id, v)}
                    label={p?.name}
                  />
                </div>
                <button
                  className="icon-button small"
                  onClick={() => setQuantity(id, 0)}
                  aria-label={`Remove ${p?.name || "item"}`}
                >
                  <X size={16} />
                </button>
              </div>
            ))}
          </div>
          <div className="cart-summary">
            <div>
              <span>Subtotal</span>
              <strong>{money(subtotal)}</strong>
            </div>
            <p>Delivery and optional gift wrapping at checkout.</p>
            <Link
              className="button green wide"
              to="/checkout"
              onClick={() => setBagOpen(false)}
            >
              Let's wrap up
            </Link>
            <button className="text-button" onClick={() => setBagOpen(false)}>
              A little more exploring
            </button>
          </div>
        </>
      )}
    </Modal>
  );
}
export function Empty({
  icon,
  title,
  text,
  action,
}: {
  icon?: ReactNode;
  title: string;
  text: string;
  action?: ReactNode;
}) {
  return (
    <div className="empty-state">
      {icon || <Sun size={38} />}
      <h2>{title}</h2>
      <p>{text}</p>
      {action}
    </div>
  );
}
export function Loading() {
  return (
    <div className="loading-state" role="status">
      <Sun className="spin" size={32} />
      <p>Gathering a little wonder…</p>
    </div>
  );
}
export function TrustStrip() {
  return (
    <div className="trust-strip">
      <span>
        <Leaf />
        Thoughtful, hands-on play
      </span>
      <span>
        <Sun />
        Curiosity comes first
      </span>
      <span>
        <Package />
        Little boxes, big discoveries
      </span>
      <span>
        <Gift />
        Made for giving joy
      </span>
    </div>
  );
}
