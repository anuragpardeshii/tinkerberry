import { useEffect, useState, type FormEvent } from "react";
import {
  Link,
  NavLink,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router-dom";
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Inbox,
  Activity,
  LogOut,
  Plus,
  ArrowUpRight,
  Save,
  Upload,
  Search,
  ArrowLeft,
  Sun,
} from "lucide-react";
import { api, categories, money, type Product, type Order } from "../types";
import { Logo, Loading, Empty } from "../components/UI";
import { useStore } from "../store";
type Session = { email: string; demo: boolean };
type Context = { session: Session };
export default function Admin() {
  const [session, setSession] = useState<Session | null>(null),
    [loading, setLoading] = useState(true),
    [demo, setDemo] = useState(false),
    [error, setError] = useState(""),
    [busy, setBusy] = useState(false);
  useEffect(() => {
    void api<Session>("/auth/me")
      .then(setSession)
      .catch(() => {})
      .finally(() => setLoading(false));
    void api<{ demo: boolean }>("/health")
      .then((v) => setDemo(v.demo))
      .catch(() => {});
  }, []);
  async function login(e?: FormEvent<HTMLFormElement>) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    const f = e ? new FormData(e.currentTarget) : null;
    try {
      setSession(
        await api<Session>(f ? "/auth/login" : "/auth/demo", {
          method: "POST",
          body: f
            ? JSON.stringify({
                email: f.get("email"),
                password: f.get("password"),
              })
            : undefined,
        }),
      );
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  if (loading) return <Loading />;
  if (!session)
    return (
      <div className="studio-login">
        <Link to="/" className="back-link">
          <ArrowLeft size={16} /> Back to the toy box
        </Link>
        <div className="login-card">
          <Logo />
          <span className="eyebrow">BEHIND THE LITTLE WONDERS</span>
          <h1>
            Welcome to
            <br />
            <em>your studio.</em>
          </h1>
          <p>
            A thoughtful little home for your products, orders and big ideas.
          </p>
          <form onSubmit={login}>
            <label>
              Email address
              <input
                name="email"
                type="email"
                required
                autoComplete="username"
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                required
                autoComplete="current-password"
              />
            </label>
            {error && (
              <p role="alert" className="error-note">
                {error}
              </p>
            )}
            <button disabled={busy} className="button green wide">
              {busy ? "Opening studio…" : "Sign in to the studio"}
            </button>
          </form>
          {demo && (
            <div className="demo-login">
              <span>LOCAL PREVIEW</span>
              <p>Explore the studio with sample products and demo orders.</p>
              <button
                className="button outline wide"
                disabled={busy}
                onClick={() => void login()}
              >
                Enter demo studio
              </button>
            </div>
          )}
        </div>
        <div className="login-art">
          <img
            src="/art/hero.svg"
            alt="A friendly dinosaur making something new"
          />
          <h2>
            Big things start
            <br />
            <em>with a little idea.</em>
          </h2>
        </div>
      </div>
    );
  return (
    <div className="studio">
      <aside className="studio-sidebar">
        <Logo small />
        <span className="studio-label">YOUR CREATIVE STUDIO</span>
        <nav>
          {[
            ["", "Overview", LayoutDashboard],
            ["products", "Products", Package],
            ["orders", "Orders", ShoppingBag],
            ["inbox", "Inbox", Inbox],
            ["activity", "Activity", Activity],
          ].map(([path, label, Icon]) => {
            const I = Icon as typeof Package;
            return (
              <NavLink key={path as string} to={`/admin/${path}`} end>
                <I size={19} />
                {label as string}
              </NavLink>
            );
          })}
        </nav>
        <div className="studio-sidebar-bottom">
          <div className="studio-tip">
            <Sun />
            <p>
              A little care behind
              <br />
              every little wonder.
            </p>
          </div>
          <Link to="/">
            View the storefront <ArrowUpRight size={16} />
          </Link>
          <button
            onClick={async () => {
              try {
                await api("/auth/logout", { method: "POST" });
                setSession(null);
              } catch (e) {
                setError((e as Error).message);
              }
            }}
          >
            <LogOut size={16} /> Sign out
          </button>
          {error && <p role="alert">{error}</p>}
        </div>
      </aside>
      <div className="studio-body">
        <header className="studio-topbar">
          <span>Tinkerberry / Studio</span>
          <div>
            {session.demo && (
              <span className="status-chip">Demo workspace</span>
            )}
            <span className="avatar">T</span>
            <span>Brand owner</span>
          </div>
        </header>
        <main className="studio-content">
          <Outlet context={{ session } satisfies Context} />
        </main>
      </div>
    </div>
  );
}
function useRecords<T>(path: string) {
  const [rows, setRows] = useState<T[]>([]),
    [error, setError] = useState(""),
    [loading, setLoading] = useState(true);
  async function reload() {
    try {
      setRows(await api<T[]>(path));
      setError("");
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setLoading(false);
    }
  }
  useEffect(() => {
    void reload();
  }, [path]);
  return { rows, error, loading, reload };
}
function Heading({
  title,
  sub,
  action,
}: {
  title: string;
  sub: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="studio-heading">
      <div>
        <span className="eyebrow">A LITTLE BEHIND THE SCENES</span>
        <h1>{title}</h1>
        <p>{sub}</p>
      </div>
      {action}
    </div>
  );
}
export function Dashboard() {
  const { session } = useOutletContext<Context>();
  const ps = useRecords<Product>("/admin/products"),
    os = useRecords<Order>("/admin/orders"),
    ins = useRecords<{ status: string }>("/admin/enquiries");
  return (
    <>
      <Heading
        title="Hello, little dreamer."
        sub="Here’s what’s growing in your corner of the world."
        action={
          <Link className="button green" to="/admin/products/new">
            <Plus size={18} /> Add a little wonder
          </Link>
        }
      />
      {[ps.error, os.error, ins.error].filter(Boolean).map((e, i) => (
        <p role="alert" key={i}>
          {e}
        </p>
      ))}
      <section className="studio-welcome">
        <div>
          <span className="eyebrow">MAKE ROOM FOR SOMETHING WONDERFUL</span>
          <h2>
            Your next big idea
            <br />
            <em>starts right here.</em>
          </h2>
          <p>
            Create a listing, add the little details, and share it with the
            world.
          </p>
          <Link to="/admin/products/new" className="underlined-link">
            Let’s make something new <ArrowUpRight size={16} />
          </Link>
        </div>
        <img src="/art/garden.svg" alt="" />
      </section>
      <div className="stat-grid">
        {[
          [
            "Products on the shelf",
            ps.rows.filter((p) => p.status === "published").length,
            "Published listings",
          ],
          [
            "Orders to pack",
            os.rows.filter((o) => ["placed", "packing"].includes(o.status))
              .length,
            session.demo ? "Demo orders" : "Awaiting fulfilment",
          ],
          [
            "Little conversations",
            ins.rows.filter((i) => i.status === "new").length,
            "New inbox messages",
          ],
          [
            "Running a little low",
            ps.rows.filter((p) => p.stock < 5).length,
            "Products below 5 units",
          ],
        ].map(([label, value, sub]) => (
          <article className="stat-card" key={label}>
            <span>{label}</span>
            <strong>{value}</strong>
            <small>{sub}</small>
          </article>
        ))}
      </div>
      <section className="studio-panel">
        <div className="panel-heading">
          <h2>Your recent little wonders</h2>
          <Link to="/admin/products">View all products →</Link>
        </div>
        <ProductTable products={ps.rows.slice(0, 5)} />
      </section>
      <p className="muted">
        Overview counts use the latest 500 products and 200 orders or enquiries.
      </p>
    </>
  );
}
function ProductTable({ products }: { products: Product[] }) {
  return (
    <div className="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Product</th>
            <th>Status</th>
            <th>Price</th>
            <th>Stock</th>
            <th />
          </tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p.id}>
              <td>
                <div className="table-product">
                  <img
                    src={p.image || "/art/gift.svg"}
                    alt=""
                    style={{ background: p.color }}
                  />
                  <div>
                    <Link to={`/admin/products/${p.id}`}>
                      <strong>{p.name}</strong>
                    </Link>
                    <small>
                      {p.sku} · {p.category}
                    </small>
                  </div>
                </div>
              </td>
              <td>
                <span className={`status-chip ${p.status}`}>{p.status}</span>
              </td>
              <td>{money(p.price)}</td>
              <td>
                <span className={p.stock < 5 ? "low-stock" : ""}>
                  {p.stock} available
                </span>
              </td>
              <td>
                <Link className="edit-link" to={`/admin/products/${p.id}`}>
                  Edit <ArrowUpRight size={15} />
                </Link>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
export function AdminProducts() {
  const { rows, error, loading } = useRecords<Product>("/admin/products"),
    [q, setQ] = useState(""),
    [status, setStatus] = useState("all");
  const filtered = rows.filter(
    (p) =>
      (status === "all" || p.status === status) &&
      `${p.name} ${p.sku}`.toLowerCase().includes(q.toLowerCase()),
  );
  return (
    <>
      <Heading
        title="Your little wonders."
        sub="Thoughtfully made. Beautifully presented. Ready for their next adventure."
        action={
          <Link to="/admin/products/new" className="button green">
            <Plus size={18} /> Add product
          </Link>
        }
      />
      <section className="studio-panel">
        <div className="admin-filters">
          <div className="search-field">
            <Search size={18} />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Find a product or SKU"
              aria-label="Search admin products"
            />
          </div>
          <select
            aria-label="Filter product status"
            value={status}
            onChange={(e) => setStatus(e.target.value)}
          >
            {["all", "draft", "in_review", "published", "archived"].map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </div>
        {error ? (
          <p role="alert">{error}</p>
        ) : loading ? (
          <Loading />
        ) : filtered.length ? (
          <ProductTable products={filtered} />
        ) : (
          <Empty
            title="Room for a new idea"
            text="Add a product or try another search."
          />
        )}
        <div className="table-footer">{filtered.length} little wonders</div>
      </section>
    </>
  );
}
const blank: Product = {
  id: "",
  name: "",
  slug: "",
  sku: "",
  category: "Art & craft",
  tagline: "",
  description: "",
  price: 0,
  mrp: 0,
  ageMin: 36,
  ageMax: 96,
  minutes: 30,
  help: "A little grown-up help",
  image: "",
  color: "#f4e5bc",
  badge: "",
  skills: [],
  contents: [],
  steps: [],
  warning: "",
  materials: "",
  featured: false,
  stock: 0,
  status: "draft",
  revision: 0,
  updatedAt: "",
};
export function ProductEditor() {
  const { id } = useParams(),
    navigate = useNavigate(),
    { refresh } = useStore();
  const [p, setP] = useState<Product>({ ...blank }),
    [loading, setLoading] = useState(id !== "new"),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [notice, setNotice] = useState(""),
    [tab, setTab] = useState("The essentials"),
    [dirty, setDirty] = useState(false);
  useEffect(() => {
    if (id === "new") {
      setP({ ...blank });
      setLoading(false);
      return;
    }
    setLoading(true);
    void api<Product[]>("/admin/products")
      .then((ps) => {
        const found = ps.find((x) => x.id === id);
        if (!found) throw Error("Product not found");
        setP(found);
        setDirty(false);
      })
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, [id]);
  useEffect(() => {
    const fn = (e: BeforeUnloadEvent) => {
      if (dirty) {
        e.preventDefault();
        e.returnValue = "";
      }
    };
    window.addEventListener("beforeunload", fn);
    return () => window.removeEventListener("beforeunload", fn);
  }, [dirty]);
  function update<K extends keyof Product>(key: K, value: Product[K]) {
    setP((old) => ({ ...old, [key]: value }));
    setDirty(true);
    setNotice("");
  }
  async function save(e?: FormEvent) {
    e?.preventDefault();
    setBusy(true);
    setError("");
    try {
      const { id: pid, status, updatedAt, ...body } = p;
      void status;
      void updatedAt;
      const saved = await api<Product>(
        pid ? `/admin/products/${pid}` : "/admin/products",
        { method: pid ? "PUT" : "POST", body: JSON.stringify(body) },
      );
      setP(saved);
      setDirty(false);
      setNotice("Draft saved. Publish when every little detail is ready.");
      if (!pid) navigate(`/admin/products/${saved.id}`, { replace: true });
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function action(a: string) {
    if (dirty) {
      setError("Save your changes before changing the publishing status.");
      return;
    }
    if (
      a === "archive" &&
      !window.confirm(
        "Remove this product from the storefront? You can publish it again later.",
      )
    )
      return;
    setBusy(true);
    setError("");
    try {
      setP(
        await api<Product>(`/admin/products/${p.id}/${a}`, {
          method: "POST",
          body: JSON.stringify({ revision: p.revision }),
        }),
      );
      setNotice(
        a === "publish"
          ? "Your little wonder is now on the shelf."
          : "Listing status updated.",
      );
      await refresh();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function upload(file?: File) {
    if (!file) return;
    setBusy(true);
    setError("");
    const f = new FormData();
    f.set("image", file);
    try {
      const r = await api<{ url: string }>("/admin/media", {
        method: "POST",
        body: f,
      });
      update("image", r.url);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const text = (key: keyof Product, label: string, multiline = false) => (
    <label>
      {label}
      {multiline ? (
        <textarea
          rows={key === "description" ? 5 : 3}
          value={p[key] as string}
          onChange={(e) => update(key, e.target.value)}
        />
      ) : (
        <input
          value={p[key] as string}
          onChange={(e) => update(key, e.target.value)}
        />
      )}
    </label>
  );
  if (loading) return <Loading />;
  return (
    <>
      <Link className="back-link" to="/admin/products">
        <ArrowLeft size={16} /> All products
      </Link>
      <Heading
        title={p.id ? "A little fine-tuning." : "Make a little wonder."}
        sub="Every little detail helps a family find their next favourite thing."
      />
      <form className="editor-layout" onSubmit={save}>
        <section className="studio-panel editor-main">
          <div className="editor-tabs">
            {[
              "The essentials",
              "Play & learning",
              "Price & stock",
              "Photography",
            ].map((t) => (
              <button
                type="button"
                className={tab === t ? "active" : ""}
                key={t}
                onClick={() => setTab(t)}
              >
                {t}
              </button>
            ))}
          </div>
          <div className="editor-fields">
            {tab === "The essentials" && (
              <>
                <h2>Meet your new little wonder</h2>
                {text("name", "Product name")}
                <div className="form-grid">
                  {text("slug", "Product URL (lowercase-with-dashes)")}
                  {text("sku", "SKU")}
                </div>
                <label>
                  Collection
                  <select
                    value={p.category}
                    onChange={(e) => update("category", e.target.value)}
                  >
                    {categories.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                </label>
                {text("tagline", "A little one-liner")}
                {text("description", "Tell its story", true)}
                <label className="check-label">
                  <input
                    type="checkbox"
                    checked={p.featured}
                    onChange={(e) => update("featured", e.target.checked)}
                  />{" "}
                  Feature on the homepage
                </label>
              </>
            )}
            {tab === "Play & learning" && (
              <>
                <h2>What’s waiting inside?</h2>
                <div className="form-grid">
                  {(["ageMin", "ageMax", "minutes"] as const).map((k) => (
                    <label key={k}>
                      {
                        {
                          ageMin: "Minimum age (months)",
                          ageMax: "Maximum age (months)",
                          minutes: "Play time (minutes)",
                        }[k]
                      }
                      <input
                        type="number"
                        min={0}
                        value={p[k]}
                        onChange={(e) => update(k, Number(e.target.value))}
                      />
                    </label>
                  ))}
                </div>
                {text("help", "Grown-up help needed")}
                {(["skills", "contents", "steps"] as const).map((k) => (
                  <label key={k}>
                    {
                      {
                        skills: "Skills to explore",
                        contents: "Inside the box",
                        steps: "How to play",
                      }[k]
                    }
                    <small>One item per line</small>
                    <textarea
                      rows={4}
                      value={p[k].join("\n")}
                      onChange={(e) => update(k, e.target.value.split("\n"))}
                    />
                  </label>
                ))}
                {text("materials", "Materials")}
                {text("warning", "Age, safety & supervision notes", true)}
              </>
            )}
            {tab === "Price & stock" && (
              <>
                <h2>A few practical little details</h2>
                <div className="form-grid">
                  <label>
                    Selling price (₹)
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={p.price / 100}
                      onChange={(e) =>
                        update(
                          "price",
                          Math.round(Number(e.target.value) * 100),
                        )
                      }
                    />
                  </label>
                  <label>
                    MRP (₹)
                    <input
                      type="number"
                      min={0}
                      step="0.01"
                      value={p.mrp / 100}
                      onChange={(e) =>
                        update("mrp", Math.round(Number(e.target.value) * 100))
                      }
                    />
                  </label>
                </div>
                <label>
                  Available units
                  <input
                    type="number"
                    min={0}
                    step={1}
                    value={p.stock}
                    onChange={(e) => update("stock", Number(e.target.value))}
                  />
                </label>
                <p className="info-note">
                  Inventory changes apply when you save. If another order
                  changes stock while you edit, reload this product before
                  saving.
                </p>
                {text("badge", "Short badge (optional)")}
              </>
            )}
            {tab === "Photography" && (
              <>
                <h2>Let it shine</h2>
                <label className="upload-zone">
                  <Upload />
                  <strong>Choose a product photograph</strong>
                  <span>JPG or PNG · up to 5 MB · 100–4096 px</span>
                  <input
                    type="file"
                    accept="image/png,image/jpeg"
                    onChange={(e) => void upload(e.target.files?.[0])}
                  />
                </label>
                <label>
                  Or choose a preview illustration
                  <select
                    value={p.image.startsWith("/art/") ? p.image : ""}
                    onChange={(e) => update("image", e.target.value)}
                  >
                    <option value="">Select illustration</option>
                    {[
                      "world",
                      "wild",
                      "rocket",
                      "garden",
                      "paint",
                      "town",
                      "ocean",
                      "gift",
                    ].map((a) => (
                      <option key={a} value={`/art/${a}.svg`}>
                        {a}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Backdrop colour
                  <div className="color-field">
                    <input
                      type="color"
                      value={p.color}
                      onChange={(e) => update("color", e.target.value)}
                    />
                    <span>{p.color}</span>
                  </div>
                </label>
              </>
            )}
          </div>
        </section>
        <aside className="editor-aside">
          <section className="studio-panel">
            <h3>A little preview</h3>
            <div className="editor-preview" style={{ background: p.color }}>
              <img src={p.image || "/art/gift.svg"} alt="Product preview" />
            </div>
            <small>{p.category}</small>
            <h2>{p.name || "Your wonderful new idea"}</h2>
            <p>{p.tagline || "A little line about a big adventure."}</p>
            <strong>{money(p.price)}</strong>
          </section>
          <section className="studio-panel publishing">
            <h3>Ready for the world?</h3>
            <span className={`status-chip ${p.status}`}>
              {p.status}
              {dirty ? " · unsaved" : ""}
            </span>
            <p>
              Saved edits stay in draft until you publish. Previously published
              content remains visible. Inventory updates immediately.
            </p>
            {error && (
              <p role="alert" className="error-note">
                {error}
              </p>
            )}
            {notice && (
              <p role="status" className="success-note">
                {notice}
              </p>
            )}
            <button className="button green wide" disabled={busy}>
              <Save size={17} />
              {busy ? "Saving…" : "Save draft"}
            </button>
            {p.id && (
              <>
                <button
                  className="button yellow wide"
                  type="button"
                  disabled={busy || dirty}
                  onClick={() => void action("publish")}
                >
                  Publish to the toy box
                </button>
                <button
                  className="text-button"
                  type="button"
                  disabled={busy || dirty}
                  onClick={() => void action("review")}
                >
                  Mark ready for review
                </button>
                <button
                  className="text-button danger"
                  type="button"
                  disabled={busy || dirty}
                  onClick={() => void action("archive")}
                >
                  Archive listing
                </button>
              </>
            )}
          </section>
        </aside>
      </form>
    </>
  );
}
export function AdminOrders() {
  const { rows, error, loading, reload } = useRecords<Order>("/admin/orders"),
    [selected, setSelected] = useState<Order | null>(null),
    [tracking, setTracking] = useState(""),
    [failure, setFailure] = useState(""),
    [busy, setBusy] = useState(false);
  const next: Record<string, string[]> = {
    placed: ["packing", "cancelled"],
    packing: ["shipped", "cancelled"],
    shipped: ["delivered"],
    delivered: ["refunded"],
  };
  async function move(status: string) {
    if (!selected) return;
    if (
      ["cancelled", "refunded"].includes(status) &&
      !window.confirm(`Mark this demo order ${status}?`)
    )
      return;
    setBusy(true);
    setFailure("");
    try {
      const o = await api<Order>(`/admin/orders/${selected.id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, tracking }),
      });
      setSelected(o);
      await reload();
    } catch (e) {
      setFailure((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <Heading
        title="Little boxes, on their way."
        sub="Follow every order from the first happy click to the doorstep."
      />
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <Loading />
      ) : (
        <div className="orders-admin-layout">
          <section className="studio-panel">
            {rows.length ? (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Order</th>
                      <th>Customer</th>
                      <th>Total</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {rows.map((o) => (
                      <tr key={o.id}>
                        <td>
                          <button
                            className="text-button"
                            onClick={() => {
                              setSelected(o);
                              setTracking(o.tracking);
                              setFailure("");
                            }}
                          >
                            {o.number}
                          </button>
                          <small>
                            {new Date(o.createdAt).toLocaleDateString()}
                          </small>
                        </td>
                        <td>{o.customer.name}</td>
                        <td>{money(o.total)}</td>
                        <td>
                          <span className="status-chip">{o.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty
                title="The first adventure is still to come"
                text="Demo orders placed in the storefront will appear here."
              />
            )}
          </section>
          {selected && (
            <section className="studio-panel order-detail">
              <span className="eyebrow">
                {selected.demo ? "DEMO ORDER" : "ORDER"}
              </span>
              <h2>{selected.number}</h2>
              <p>
                {selected.customer.name}
                <br />
                {selected.customer.email}
                <br />
                {selected.customer.phone}
              </p>
              <p>
                {selected.customer.address}
                <br />
                {selected.customer.city} {selected.customer.pincode}
              </p>
              {selected.lines.map((l) => (
                <div className="order-line" key={l.productId}>
                  <span>
                    {l.name} × {l.quantity}
                  </span>
                  <strong>{money(l.price * l.quantity)}</strong>
                </div>
              ))}
              {selected.giftMessage && (
                <blockquote>{selected.giftMessage}</blockquote>
              )}
              <p>
                Total: <strong>{money(selected.total)}</strong>
              </p>
              <p>Payment: {selected.paymentStatus}</p>
              {selected.status === "packing" && (
                <label>
                  Shipment reference
                  <input
                    value={tracking}
                    onChange={(e) => setTracking(e.target.value)}
                    placeholder="Demo tracking reference"
                  />
                </label>
              )}
              {failure && (
                <p role="alert" className="error-note">
                  {failure}
                </p>
              )}
              <div className="order-actions">
                {(next[selected.status] || []).map((s) => (
                  <button
                    className="button outline small"
                    key={s}
                    disabled={busy}
                    onClick={() => void move(s)}
                  >
                    Mark {s}
                  </button>
                ))}
              </div>
              <small>
                Demo fulfilment only. Refund status does not move money or
                restock returned items.
              </small>
            </section>
          )}
        </div>
      )}
    </>
  );
}
type Enquiry = {
  _id: string;
  name: string;
  email: string;
  kind: string;
  message: string;
  status: string;
  createdAt: string;
};
export function AdminInbox() {
  const { rows, error, loading, reload } =
      useRecords<Enquiry>("/admin/enquiries"),
    [failure, setFailure] = useState("");
  async function resolve(i: Enquiry) {
    try {
      await api(`/admin/enquiries/${i._id}`, {
        method: "PATCH",
        body: JSON.stringify({
          status: i.status === "new" ? "resolved" : "new",
        }),
      });
      await reload();
    } catch (e) {
      setFailure((e as Error).message);
    }
  }
  return (
    <>
      <Heading
        title="Little conversations."
        sub="Customer notes, school enquiries and newsletter signups, all together."
      />
      {(error || failure) && <p role="alert">{error || failure}</p>}
      {loading ? (
        <Loading />
      ) : rows.length ? (
        <div className="inbox-grid">
          {rows.map((i) => (
            <article className="studio-panel" key={i._id}>
              <div className="panel-heading">
                <span className="status-chip">
                  {i.kind} · {i.status}
                </span>
                <small>{new Date(i.createdAt).toLocaleDateString()}</small>
              </div>
              <h2>{i.name}</h2>
              <p>{i.email}</p>
              <p className="enquiry-message">{i.message}</p>
              <button
                className="button outline small"
                onClick={() => void resolve(i)}
              >
                {i.status === "new" ? "Mark resolved" : "Reopen message"}
              </button>
            </article>
          ))}
        </div>
      ) : (
        <Empty
          title="A quiet little inbox"
          text="New messages from your contact forms will appear here."
        />
      )}
      <p className="muted">
        Messages are stored here. Email delivery and marketing campaigns are not
        connected.
      </p>
    </>
  );
}
export function AdminActivity() {
  const { rows, error, loading } = useRecords<{
    _id: string;
    actor: string;
    action: string;
    entityId: string;
    at: string;
  }>("/admin/audit");
  return (
    <>
      <Heading
        title="The little things, recorded."
        sub="A trail of product edits, media uploads and order updates."
      />
      {error && <p role="alert">{error}</p>}
      {loading ? (
        <Loading />
      ) : (
        <section className="studio-panel">
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>When</th>
                  <th>Action</th>
                  <th>By</th>
                  <th>Reference</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r._id}>
                    <td>{new Date(r.at).toLocaleString()}</td>
                    <td>{r.action}</td>
                    <td>{r.actor}</td>
                    <td>
                      <code>{r.entityId}</code>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {!rows.length && (
            <Empty
              title="A fresh little start"
              text="Your studio activity will appear here."
            />
          )}
        </section>
      )}
    </>
  );
}
