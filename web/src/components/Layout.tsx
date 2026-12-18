import { useState, type FormEvent } from "react";
import { Link, NavLink, Outlet, useNavigate } from "react-router-dom";
import {
  Search,
  ShoppingBag,
  Heart,
  Menu,
  X,
  ChevronDown,
  Instagram,
  Sun,
  Mail,
  Scale,
} from "lucide-react";
import { useStore } from "../store";
import { api, categories } from "../types";
import { Logo, CartDrawer } from "./UI";

export function Layout() {
  const { bag, setBagOpen, wishlist, compare } = useStore();
  const [menu, setMenu] = useState(false),
    [ageOpen, setAgeOpen] = useState(false),
    [searchOpen, setSearchOpen] = useState(false),
    [query, setQuery] = useState("");
  const navigate = useNavigate();
  function search(e: FormEvent) {
    e.preventDefault();
    setSearchOpen(false);
    navigate(`/shop?q=${encodeURIComponent(query)}`);
  }
  return (
    <>
      <a href="#main-content" className="skip-link">
        Skip to content
      </a>
      <div className="announcement">
        <Sun size={14} />
        <span>A little box. A whole lot of possibility.</span>
        <span className="announcement-right">Free delivery over ₹999</span>
      </div>
      <header className="site-header">
        <div className="header-inner">
          <Logo />
          <nav
            className={menu ? "main-nav open" : "main-nav"}
            aria-label="Main navigation"
          >
            <NavLink to="/shop" onClick={() => setMenu(false)}>
              The toy box
            </NavLink>
            <div className="age-menu">
              <button
                aria-expanded={ageOpen}
                onClick={() => setAgeOpen(!ageOpen)}
              >
                Shop by age <ChevronDown size={13} />
              </button>
              {ageOpen && (
                <div className="age-dropdown">
                  {[
                    [3, "3–4 years", "Little beginnings"],
                    [5, "5–6 years", "Growing imaginations"],
                    [7, "7–8 years", "Curious explorers"],
                    [9, "9+ years", "Big little thinkers"],
                  ].map(([n, label, sub]) => (
                    <Link
                      key={n}
                      to={`/shop?age=${n}`}
                      onClick={() => {
                        setAgeOpen(false);
                        setMenu(false);
                      }}
                    >
                      <strong>{label}</strong>
                      <small>{sub}</small>
                    </Link>
                  ))}
                </div>
              )}
            </div>
            <NavLink to="/gift-finder" onClick={() => setMenu(false)}>
              Find a little gift <span className="nav-star">✦</span>
            </NavLink>
            <NavLink to="/our-story" onClick={() => setMenu(false)}>
              Our little story
            </NavLink>
          </nav>
          <div className="header-actions">
            <button
              className="icon-button"
              aria-label="Search the toy box"
              onClick={() => setSearchOpen(!searchOpen)}
            >
              <Search size={21} />
            </button>
            <Link
              to="/wishlist"
              className="icon-button heart-nav"
              aria-label={`Saved wonders (${wishlist.length})`}
            >
              <Heart size={21} />
              {wishlist.length > 0 && <i />}
            </Link>
            <button
              className="bag-button"
              onClick={() => setBagOpen(true)}
              aria-label={`Open bag (${bag.reduce((s, l) => s + l.quantity, 0)})`}
            >
              <ShoppingBag size={20} />
              <span className="bag-label">Bag</span>
              <b>{bag.reduce((s, l) => s + l.quantity, 0)}</b>
            </button>
            <button
              className="icon-button mobile-menu-toggle"
              onClick={() => setMenu(!menu)}
              aria-label="Toggle navigation"
              aria-expanded={menu}
            >
              {menu ? <X /> : <Menu />}
            </button>
          </div>
        </div>
        {searchOpen && (
          <form onSubmit={search} className="header-search">
            <Search size={21} />
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="What are they curious about?"
              aria-label="Search products"
            />
            <button className="button green small">Explore</button>
            <button
              className="icon-button"
              type="button"
              onClick={() => setSearchOpen(false)}
              aria-label="Close search"
            >
              <X />
            </button>
          </form>
        )}
      </header>
      <main id="main-content">
        <Outlet />
      </main>
      <Footer />
      <CartDrawer />
      {compare.length > 0 && (
        <Link className="compare-float" to="/compare">
          <Scale size={18} /> Compare your wonders{" "}
          <span>{compare.length}/3</span>
        </Link>
      )}
    </>
  );
}
function Footer() {
  const [email, setEmail] = useState(""),
    [state, setState] = useState(""),
    [busy, setBusy] = useState(false);
  async function subscribe(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    try {
      await api("/enquiries", {
        method: "POST",
        body: JSON.stringify({
          name: "Newsletter subscriber",
          email,
          kind: "newsletter",
          message:
            "Please send me occasional play ideas and product news. I consent to email updates.",
        }),
      });
      setState(
        "You’re on the list. A little hello is on its way when we launch.",
      );
      setEmail("");
    } catch (e) {
      setState((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <footer className="site-footer">
      <section className="newsletter">
        <div>
          <span className="eyebrow">A LITTLE SOMETHING IN YOUR INBOX</span>
          <h2>
            Good ideas. <em>Happy little days.</em>
          </h2>
          <p>Fresh play ideas and new discoveries. Just the good stuff.</p>
        </div>
        <form onSubmit={subscribe}>
          <div className="newsletter-input">
            <Mail size={20} />
            <input
              type="email"
              required
              aria-label="Email for play ideas"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your email address"
            />
            <button disabled={busy}>{busy ? "Joining…" : "Count me in"}</button>
          </div>
          <small>
            By joining, you agree to receive occasional emails. Unsubscribe
            anytime.
          </small>
          {state && (
            <p role="status" className="form-note">
              {state}
            </p>
          )}
        </form>
        <span className="newsletter-doodle" aria-hidden="true">
          ✷
        </span>
      </section>
      <div className="footer-main">
        <div className="footer-brand">
          <Logo small />
          <p>
            For the big ideas in little heads.
            <br />A world of play, one discovery at a time.
          </p>
          <div className="footer-social">
            <Link to="/our-story" aria-label="Our creative community">
              <Instagram size={20} />
            </Link>
            <Link to="/support" aria-label="Say hello">
              <Mail size={20} />
            </Link>
            <span>Made with a little wonder.</span>
          </div>
        </div>
        <div>
          <h3>The toy box</h3>
          {categories.slice(0, 4).map((c) => (
            <Link key={c} to={`/shop?category=${encodeURIComponent(c)}`}>
              {c}
            </Link>
          ))}
        </div>
        <div>
          <h3>A helping hand</h3>
          <Link to="/support">Get in touch</Link>
          <Link to="/orders">Find my order</Link>
          <Link to="/shipping-returns">Delivery & returns</Link>
          <Link to="/bulk-orders">Schools & little celebrations</Link>
        </div>
        <div>
          <h3>Get to know us</h3>
          <Link to="/our-story">Our little story</Link>
          <Link to="/play-journal">The play journal</Link>
          <Link to="/privacy">Privacy & your data</Link>
          <Link to="/admin">Tinkerberry studio</Link>
        </div>
      </div>
      <div className="footer-bottom">
        <span>
          © {new Date().getFullYear()} Tinkerberry. A little world of wonder.
        </span>
        <Link to="/about-preview">Concept store · Explore the preview</Link>
        <span className="footer-made">
          PLAY. MAKE. GROW. <Sun size={14} />
        </span>
      </div>
    </footer>
  );
}
