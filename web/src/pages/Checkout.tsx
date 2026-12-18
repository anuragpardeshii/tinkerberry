import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import {
  Check,
  Gift,
  Lock,
  Package,
  ShoppingBag,
  Sun,
  Trash2,
} from "lucide-react";
import { useStore } from "../store";
import { api, money, type Customer, type Order } from "../types";
import { Empty, Loading, Quantity } from "../components/UI";

function tokens(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem("tb-orders") || "{}");
  } catch {
    return {};
  }
}
export function Checkout() {
  const { bag, products, setQuantity, clear, refresh, loading } = useStore(),
    navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer>({
      name: "",
      email: "",
      phone: "",
      address: "",
      city: "",
      pincode: "",
    }),
    [gift, setGift] = useState(false),
    [message, setMessage] = useState(""),
    [accepted, setAccepted] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [demo, setDemo] = useState<boolean | null>(null);
  const attempt = useRef<{
    payload: string;
    key: string;
    token: string;
  } | null>(null);
  useEffect(() => {
    api<{ demo: boolean }>("/health")
      .then((x) => setDemo(x.demo))
      .catch(() => setDemo(false));
  }, []);
  const lines = bag.map((l) => ({
    ...l,
    p: products.find((p) => p.id === l.id),
  }));
  const invalid = lines.some((l) => !l.p || l.quantity > l.p.stock);
  const subtotal = lines.reduce(
      (s, l) => s + (l.p?.price || 0) * l.quantity,
      0,
    ),
    shipping = subtotal >= 99900 ? 0 : 7900,
    giftFee = gift ? 4900 : 0,
    total = subtotal + shipping + giftFee;
  async function submit(e: FormEvent) {
    e.preventDefault();
    if (invalid || !accepted || !demo) return;
    setBusy(true);
    setError("");
    const payload = JSON.stringify({
      customer,
      lines: bag.map((l) => ({ productId: l.id, quantity: l.quantity })),
      giftWrap: gift,
      giftMessage: message,
      expectedTotal: total,
    });
    try {
      const digest = Array.from(
        new Uint8Array(
          await crypto.subtle.digest(
            "SHA-256",
            new TextEncoder().encode(payload),
          ),
        ),
      )
        .map((x) => x.toString(16).padStart(2, "0"))
        .join("");
      let saved: { payload: string; key: string; token: string } | null = null;
      try {
        saved = JSON.parse(sessionStorage.getItem("tb-checkout") || "null");
      } catch {
        /* invalid cache is discarded */
      }
      if (!attempt.current || attempt.current.payload !== digest)
        attempt.current =
          saved?.payload === digest
            ? saved
            : {
                payload: digest,
                key: crypto.randomUUID(),
                token: crypto.randomUUID() + crypto.randomUUID(),
              };
      sessionStorage.setItem("tb-checkout", JSON.stringify(attempt.current));
      const o = await api<Order>("/orders", {
        method: "POST",
        headers: {
          "Idempotency-Key": attempt.current.key,
          "X-Order-Token": attempt.current.token,
        },
        body: payload,
      });
      localStorage.setItem(
        "tb-orders",
        JSON.stringify({ ...tokens(), [o.id]: attempt.current.token }),
      );
      sessionStorage.removeItem("tb-checkout");
      clear();
      await refresh();
      navigate(`/orders/${o.id}`);
    } catch (e) {
      setError((e as Error).message);
      await refresh();
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Loading />;
  if (!bag.length)
    return (
      <div className="section">
        <Empty
          icon={<ShoppingBag size={42} />}
          title="A little adventure starts with a little bag."
          text="Find something lovely in the toy box first."
          action={
            <Link className="button green" to="/shop">
              Explore the toy box
            </Link>
          }
        />
      </div>
    );
  return (
    <div className="section checkout-page">
      <div className="breadcrumbs">
        <Link to="/shop">The toy box</Link>
        <span>/</span>Checkout
      </div>
      <div className="page-heading">
        <span className="eyebrow">ALMOST TIME FOR A LITTLE JOY</span>
        <h1>
          Let’s <em>wrap this up.</em>
        </h1>
        <p>A few little details, and your next adventure is in the bag.</p>
      </div>
      <div className="checkout-grid">
        <form className="checkout-form" onSubmit={submit}>
          <div className="demo-callout">
            <Sun size={23} />
            <div>
              <strong>You’re exploring a concept store.</strong>
              <p>
                {demo
                  ? "Try a demo order using sample details. No payment is collected and no products are dispatched."
                  : "Checkout is not enabled. Please return when payment and delivery services are connected."}
              </p>
            </div>
          </div>
          <div className="form-section-heading">
            <h2>Where shall the wonder go?</h2>
            <button
              className="text-button"
              type="button"
              onClick={() =>
                setCustomer({
                  name: "Alex Example",
                  email: "alex@example.com",
                  phone: "9876543210",
                  address: "12 Example Lane",
                  city: "Mumbai",
                  pincode: "400001",
                })
              }
            >
              Use sample details
            </button>
          </div>
          <div className="form-grid">
            <Field
              label="Your full name"
              name="name"
              value={customer.name}
              onChange={(v) => setCustomer({ ...customer, name: v })}
              autoComplete="name"
            />
            <Field
              label="Email address"
              name="email"
              type="email"
              value={customer.email}
              onChange={(v) => setCustomer({ ...customer, email: v })}
              autoComplete="email"
            />
            <Field
              label="Mobile number"
              name="phone"
              type="tel"
              value={customer.phone}
              onChange={(v) => setCustomer({ ...customer, phone: v })}
              autoComplete="tel-national"
              pattern="[6-9][0-9]{9}"
            />
            <Field
              label="Pincode"
              name="pincode"
              value={customer.pincode}
              onChange={(v) => setCustomer({ ...customer, pincode: v })}
              autoComplete="postal-code"
              pattern="[1-9][0-9]{5}"
            />
            <Field
              label="Address"
              name="address"
              value={customer.address}
              onChange={(v) => setCustomer({ ...customer, address: v })}
              autoComplete="street-address"
              wide
            />
            <Field
              label="City"
              name="city"
              value={customer.city}
              onChange={(v) => setCustomer({ ...customer, city: v })}
              autoComplete="address-level2"
            />
          </div>
          <div className="gift-check">
            <label>
              <input
                type="checkbox"
                checked={gift}
                onChange={(e) => setGift(e.target.checked)}
              />
              <Gift />
              <span>
                <strong>Add a little gift-wrap magic</strong>
                <small>A thoughtful finishing touch · ₹49</small>
              </span>
            </label>
            {gift && (
              <label className="field">
                A note from you
                <textarea
                  value={message}
                  onChange={(e) => setMessage(e.target.value)}
                  maxLength={240}
                  placeholder="For all your wonderful little ideas…"
                />
                <small>{message.length}/240 characters</small>
              </label>
            )}
          </div>
          <label className="consent-label">
            <input
              type="checkbox"
              checked={accepted}
              onChange={(e) => setAccepted(e.target.checked)}
              required
            />
            I understand this is a demo order. No real payment or delivery will
            take place.
          </label>
          {error && (
            <div className="form-error" role="alert">
              {error}
            </div>
          )}
          {invalid && (
            <div className="form-error" role="alert">
              An item’s availability changed. Update your bag before continuing.
            </div>
          )}
          <button
            className="button green wide"
            disabled={busy || !demo || invalid}
          >
            <Lock size={17} />
            {busy
              ? "Packing up your demo order…"
              : `Place demo order · ${money(total)}`}
          </button>
          <p className="checkout-fine">
            Your order is saved in the Tinkerberry studio so you can explore the
            full workflow.
          </p>
        </form>
        <aside className="checkout-summary">
          <h2>
            A bag of happy things{" "}
            <span>{bag.reduce((s, l) => s + l.quantity, 0)}</span>
          </h2>
          {lines.map(({ id, quantity, p }) => (
            <div className="checkout-line" key={id}>
              <img
                src={p?.image || "/art/gift.svg"}
                alt=""
                style={{ background: p?.color }}
              />
              <div>
                <h3>{p?.name || "Unavailable item"}</h3>
                <strong>{money((p?.price || 0) * quantity)}</strong>
                <Quantity
                  value={quantity}
                  onChange={(v) => setQuantity(id, v)}
                  max={p?.stock || 0}
                  label={p?.name}
                />
              </div>
              <button
                className="icon-button small"
                type="button"
                onClick={() => setQuantity(id, 0)}
                aria-label={`Remove ${p?.name || "item"}`}
              >
                <Trash2 size={16} />
              </button>
            </div>
          ))}
          <dl className="totals">
            <div>
              <dt>Subtotal</dt>
              <dd>{money(subtotal)}</dd>
            </div>
            <div>
              <dt>Delivery</dt>
              <dd>{shipping ? money(shipping) : "On us"}</dd>
            </div>
            {gift && (
              <div>
                <dt>Gift wrapping</dt>
                <dd>{money(giftFee)}</dd>
              </div>
            )}
            <div className="total">
              <dt>Total</dt>
              <dd>{money(total)}</dd>
            </div>
          </dl>
          <div className="summary-doodle">
            <Package />
            <span>
              Little boxes.
              <br />
              <em>Big possibilities.</em>
            </span>
            <Sun />
          </div>
        </aside>
      </div>
    </div>
  );
}
function Field({
  label,
  name,
  value,
  onChange,
  type = "text",
  autoComplete,
  pattern,
  wide = false,
}: {
  label: string;
  name: string;
  value: string;
  onChange: (s: string) => void;
  type?: string;
  autoComplete?: string;
  pattern?: string;
  wide?: boolean;
}) {
  return (
    <label className={`field ${wide ? "span-2" : ""}`}>
      {label}
      <input
        required
        name={name}
        type={type}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        autoComplete={autoComplete}
        pattern={pattern}
        maxLength={name === "address" ? 300 : 100}
      />
    </label>
  );
}
export function Orders() {
  const { id } = useParams();
  const [orders, setOrders] = useState<Order[]>([]),
    [loading, setLoading] = useState(true),
    [error, setError] = useState("");
  useEffect(() => {
    setLoading(true);
    const saved = tokens();
    const ids = id ? [id] : Object.keys(saved);
    Promise.all(
      ids.map((key) =>
        api<Order>(`/orders/${key}`, {
          headers: { "X-Order-Token": saved[key] || "" },
        }),
      ),
    )
      .then(setOrders)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);
  if (loading) return <Loading />;
  return (
    <div className="section orders-page">
      <div className="page-heading">
        <span className="eyebrow">YOUR LITTLE ADVENTURES</span>
        <h1>
          {id ? "A little joy, " : "Your little "}
          <em>{id ? "all lined up." : "orders."}</em>
        </h1>
        <p>
          {id
            ? "Your demo order is saved. No money has been charged."
            : "Demo orders placed in this browser will appear here."}
        </p>
      </div>
      {error ? (
        <Empty
          title="We couldn’t find that order here."
          text="For privacy, order access is saved in the browser used at checkout. Contact support if you need help."
          action={
            <Link to="/support" className="button green">
              A helping hand
            </Link>
          }
        />
      ) : !orders.length ? (
        <Empty
          icon={<Package size={40} />}
          title="Your first adventure is waiting."
          text="Once you place a demo order, you can follow its little journey here."
          action={
            <Link to="/shop" className="button green">
              Explore the toy box
            </Link>
          }
        />
      ) : (
        orders.map((o) => (
          <article className="order-card" key={o.id}>
            <div className="order-card-header">
              <div>
                <span className="eyebrow">{o.number}</span>
                <h2>
                  {o.status === "cancelled"
                    ? "Order cancelled"
                    : o.status === "refunded"
                      ? "Demo refund recorded"
                      : "A little box of possibility"}
                </h2>
                <small>
                  {new Date(o.createdAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  })}
                </small>
              </div>
              <span className={`status status-${o.status}`}>{o.status}</span>
            </div>
            <div className="order-timeline">
              {o.timeline.map((event, i) => (
                <div key={i}>
                  <Check size={17} />
                  <span>
                    {event.status}
                    <small>{new Date(event.at).toLocaleString("en-IN")}</small>
                  </span>
                </div>
              ))}
            </div>
            {o.lines.map((l) => (
              <div className="order-line" key={l.productId}>
                <img src={l.image} alt="" />
                <div>
                  <strong>{l.name}</strong>
                  <small>Quantity {l.quantity}</small>
                </div>
                <strong>{money(l.price * l.quantity)}</strong>
              </div>
            ))}
            <div className="order-card-footer">
              <span>Demo order · No payment collected</span>
              <strong>Total {money(o.total)}</strong>
            </div>
            {o.tracking && <p>Tracking reference: {o.tracking}</p>}
            {!id && (
              <Link className="underlined-link" to={`/orders/${o.id}`}>
                View this little journey
              </Link>
            )}
          </article>
        ))
      )}
    </div>
  );
}
