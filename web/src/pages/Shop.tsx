import { useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import {
  Search,
  SlidersHorizontal,
  X,
  Heart,
  Clock,
  Hand,
  Package,
  Gift,
  Check,
  ChevronDown,
  Leaf,
  Sun,
  Scale,
} from "lucide-react";
import { useStore } from "../store";
import { age, categories, money } from "../types";
import { ProductCard, Loading, Empty, Quantity, Spark } from "../components/UI";

export function Shop({ saved = false }: { saved?: boolean }) {
  const { products, loading, error, refresh, wishlist } = useStore();
  const [params, setParams] = useSearchParams();
  const [filtersOpen, setFiltersOpen] = useState(false);
  const category = params.get("category") || "",
    query = params.get("q") || "",
    selectedAge = params.get("age") || "",
    budget = params.get("budget") || "",
    sort = params.get("sort") || "featured";
  function filter(key: string, value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    setParams(next);
  }
  let list = products.filter(
    (p) =>
      (!saved || wishlist.includes(p.id)) &&
      (!category || p.category === category) &&
      (!query ||
        (p.name + " " + p.tagline + " " + p.category)
          .toLowerCase()
          .includes(query.toLowerCase())) &&
      (!selectedAge ||
        (p.ageMin <= Number(selectedAge) * 12 &&
          p.ageMax >= Number(selectedAge) * 12)) &&
      (!budget || p.price <= Number(budget)),
  );
  list = [...list].sort((a, b) =>
    sort === "price-low"
      ? a.price - b.price
      : sort === "price-high"
        ? b.price - a.price
        : sort === "newest"
          ? new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime()
          : Number(b.featured) - Number(a.featured),
  );
  return (
    <>
      <div className="page-banner shop-banner">
        <div className="section">
          <div className="breadcrumbs">
            <Link to="/">Home</Link>
            <span>/</span>
            <span>{saved ? "Saved wonders" : "The toy box"}</span>
          </div>
          <span className="eyebrow">
            {saved
              ? "KEEP A LITTLE JOY FOR LATER"
              : "A LITTLE SOMETHING FOR EVERY CURIOUS MIND"}
          </span>
          <h1>
            {saved ? "Your saved " : category || "Open a little "}
            <em>{saved ? "wonders." : category ? "" : "world of wonder."}</em>
            <Spark />
          </h1>
          <p>
            {saved
              ? "All the little things that caught your eye."
              : "Big discoveries, happy making, and the joy of doing it themselves."}
          </p>
        </div>
        <div className="banner-flower" aria-hidden="true">
          ✳
        </div>
      </div>
      <div className="section shop-layout">
        <aside className={`shop-filters ${filtersOpen ? "open" : ""}`}>
          <div className="filters-heading">
            <h2>A little guidance</h2>
            <button
              className="icon-button mobile-filter-close"
              aria-label="Close filters"
              onClick={() => setFiltersOpen(false)}
            >
              <X />
            </button>
          </div>
          <fieldset>
            <legend>What sparks their curiosity?</legend>
            <label className="radio-label">
              <input
                type="radio"
                name="category"
                checked={!category}
                onChange={() => filter("category", "")}
              />
              All little wonders
            </label>
            {categories.map((c) => (
              <label key={c} className="radio-label">
                <input
                  type="radio"
                  name="category"
                  checked={category === c}
                  onChange={() => filter("category", c)}
                />
                {c}
              </label>
            ))}
          </fieldset>
          <fieldset>
            <legend>How old is your little one?</legend>
            <div className="age-chips">
              {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                <button
                  key={n}
                  className={selectedAge === String(n) ? "active" : ""}
                  onClick={() =>
                    filter("age", selectedAge === String(n) ? "" : String(n))
                  }
                >
                  {n}
                  {n === 10 ? "+" : ""}
                </button>
              ))}
            </div>
            <small>
              Age in years. Match the activity to their confidence, too.
            </small>
          </fieldset>
          <fieldset>
            <legend>A happy little budget</legend>
            <select
              aria-label="Maximum price"
              value={budget}
              onChange={(e) => filter("budget", e.target.value)}
            >
              <option value="">All prices</option>
              <option value="50000">Under ₹500</option>
              <option value="80000">Under ₹800</option>
              <option value="100000">Under ₹1,000</option>
              <option value="150000">Under ₹1,500</option>
            </select>
          </fieldset>
          {params.size > 0 && (
            <button className="text-button" onClick={() => setParams({})}>
              Clear all filters
            </button>
          )}
          <div className="filter-help">
            <Gift />
            <h3>A gift-shaped question?</h3>
            <p>Find a little something that feels just right.</p>
            <Link to="/gift-finder">Try our gift finder</Link>
          </div>
        </aside>
        <div className="shop-results">
          <div className="shop-toolbar">
            <div className="search-box">
              <Search size={19} />
              <input
                aria-label="Search the catalogue"
                value={query}
                onChange={(e) => filter("q", e.target.value)}
                placeholder="Search little wonders…"
              />
            </div>
            <button
              className="button outline mobile-filter-toggle"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal size={18} />
              Filters
            </button>
            <select
              aria-label="Sort products"
              value={sort}
              onChange={(e) => filter("sort", e.target.value)}
            >
              <option value="featured">Our favourites first</option>
              <option value="price-low">Price: low to high</option>
              <option value="price-high">Price: high to low</option>
              <option value="newest">Newest discoveries</option>
            </select>
          </div>
          <div className="results-caption">
            <span>
              {list.length} little {list.length === 1 ? "wonder" : "wonders"} to
              discover
            </span>
            {selectedAge && (
              <button className="filter-chip" onClick={() => filter("age", "")}>
                Age {selectedAge}
                <X size={13} />
              </button>
            )}
            {category && (
              <button
                className="filter-chip"
                onClick={() => filter("category", "")}
              >
                {category}
                <X size={13} />
              </button>
            )}
          </div>
          {loading ? (
            <Loading />
          ) : error ? (
            <Empty
              title="Let's give that another try"
              text={error}
              action={
                <button className="button green" onClick={() => void refresh()}>
                  Reload the toy box
                </button>
              }
            />
          ) : list.length ? (
            <div className="product-grid shop-product-grid">
              {list.map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
            </div>
          ) : (
            <Empty
              icon={<Search size={38} />}
              title={
                saved
                  ? "Your favourites are waiting to be found."
                  : "A little too specific?"
              }
              text={
                saved
                  ? "Tap a heart on any toy to keep it here."
                  : "Try another word or give your filters a little more room."
              }
              action={
                <Link
                  to="/shop"
                  className="button green"
                  onClick={() => setParams({})}
                >
                  Explore all wonders
                </Link>
              }
            />
          )}
        </div>
      </div>
    </>
  );
}
export function ProductPage() {
  const { slug } = useParams();
  const {
    products,
    loading,
    error,
    add,
    wishlist,
    toggleWish,
    toggleCompare,
    compare,
  } = useStore();
  const [qty, setQty] = useState(1),
    [pincode, setPincode] = useState(""),
    [delivery, setDelivery] = useState("");
  const p = products.find((p) => p.slug === slug);
  if (loading) return <Loading />;
  if (!p)
    return (
      <Empty
        title="This wonder is taking a little break."
        text={error || "It may have moved to another corner of the toy box."}
        action={
          <Link to="/shop" className="button green">
            Back to the toy box
          </Link>
        }
      />
    );
  const related = products
    .filter((x) => x.id !== p.id && (x.category === p.category || x.featured))
    .slice(0, 4);
  return (
    <>
      <div className="section product-page">
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <span>/</span>
          <Link to="/shop">The toy box</Link>
          <span>/</span>
          <span>{p.name}</span>
        </div>
        <div className="product-detail-grid">
          <div>
            <div className="detail-art" style={{ background: p.color }}>
              <img src={p.image} alt={`${p.name} concept packaging`} />
              <span className="detail-art-note">
                <Spark /> A LITTLE BOX OF POSSIBILITY
              </span>
            </div>
            <p className="concept-note">
              Original concept illustration. Final product details will be
              confirmed before launch.
            </p>
          </div>
          <div className="detail-copy">
            <span className="eyebrow">
              {p.category} <span>·</span> {age(p.ageMin)}
            </span>
            <h1>{p.name}</h1>
            <p className="detail-tagline">{p.tagline}</p>
            <div className="prices detail-price">
              <strong>{money(p.price)}</strong>
              {p.mrp > p.price && <del>{money(p.mrp)}</del>}
              {p.mrp > p.price && <span>Save {money(p.mrp - p.price)}</span>}
            </div>
            <small>
              Displayed demo price · no real payments in this preview
            </small>
            <div className="detail-facts">
              <span>
                <Clock size={20} />
                <strong>{p.minutes} min</strong>
                <small>suggested playtime</small>
              </span>
              <span>
                <Hand size={20} />
                <strong>{p.help}</strong>
                <small>make it their kind of play</small>
              </span>
            </div>
            <p>{p.description}</p>
            <div className="detail-purchase">
              <Quantity
                value={qty}
                onChange={(v) => setQty(Math.max(1, v))}
                max={Math.min(p.stock, 20)}
              />
              <button
                className="button green"
                disabled={!p.stock}
                onClick={() => add(p, qty)}
              >
                {p.stock
                  ? "Add a little wonder to my bag"
                  : "Taking a little rest"}
                <Package size={19} />
              </button>
              <button
                className={`icon-button detail-heart ${wishlist.includes(p.id) ? "is-active" : ""}`}
                aria-label="Save this product"
                aria-pressed={wishlist.includes(p.id)}
                onClick={() => toggleWish(p.id)}
              >
                <Heart
                  fill={wishlist.includes(p.id) ? "currentColor" : "none"}
                />
              </button>
            </div>
            <div className="stock-note">
              <span className={p.stock ? "stock-dot" : "stock-dot sold"} />
              {p.stock
                ? "On the shelf and ready for your next adventure."
                : "Currently sold out."}
            </div>
            <form
              className="pincode-form"
              onSubmit={(e) => {
                e.preventDefault();
                setDelivery(
                  /^[1-9]\d{5}$/.test(pincode)
                    ? "Preview estimate: 4–7 business days. Live courier serviceability will be confirmed at launch."
                    : "Please enter a valid six-digit pincode.",
                );
              }}
            >
              <label htmlFor="pincode">A little delivery check</label>
              <div>
                <input
                  id="pincode"
                  inputMode="numeric"
                  maxLength={6}
                  value={pincode}
                  onChange={(e) => setPincode(e.target.value)}
                  placeholder="Enter your pincode"
                  required
                />
                <button>Check</button>
              </div>
              {delivery && <p role="status">{delivery}</p>}
            </form>
            <button
              className="text-button compare-detail"
              onClick={() => toggleCompare(p.id)}
            >
              <Scale size={16} />
              {compare.includes(p.id)
                ? "Remove from comparison"
                : "Compare with another little wonder"}
            </button>
            <div className="product-accordions">
              <details open>
                <summary>
                  What’s in this little box <ChevronDown size={17} />
                </summary>
                <ul>
                  {p.contents.map((c) => (
                    <li key={c}>
                      <Check size={15} />
                      {c}
                    </li>
                  ))}
                </ul>
              </details>
              <details>
                <summary>
                  Good things to know <ChevronDown size={17} />
                </summary>
                <p>
                  <strong>Materials:</strong> {p.materials}
                </p>
                <p>{p.warning}</p>
              </details>
              <details>
                <summary>
                  Delivery, gifting & returns <ChevronDown size={17} />
                </summary>
                <p>
                  Try the gift-wrap option and a personal note at checkout. This
                  is a concept store: demo orders are saved, but no payment is
                  collected and nothing is dispatched.
                </p>
                <Link to="/shipping-returns">
                  Read our delivery & returns notes
                </Link>
              </details>
            </div>
          </div>
        </div>
      </div>
      <section className="how-to-play">
        <div className="section">
          <span className="eyebrow">OPEN THE BOX. OPEN THE POSSIBILITIES.</span>
          <h2>
            Just a little start.
            <br />
            <em>Then let them lead.</em>
          </h2>
          <div className="play-steps">
            {p.steps.map((step, i) => (
              <article key={step}>
                <span>{["✳", "✦", "♡"][i % 3]}</span>
                <h3>{["Explore", "Try", "Make it yours"][i % 3]}</h3>
                <p>{step}</p>
              </article>
            ))}
          </div>
          <div className="skill-pills">
            {p.skills.map((s) => (
              <span key={s}>
                <Leaf size={15} />
                {s}
              </span>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">CURIOSITY LOVES COMPANY</span>
            <h2>
              A little more <em>to explore.</em>
            </h2>
          </div>
          <Link to="/shop" className="underlined-link">
            The whole toy box
          </Link>
        </div>
        <div className="product-grid">
          {related.map((p) => (
            <ProductCard key={p.id} product={p} />
          ))}
        </div>
      </section>
    </>
  );
}
export function Compare() {
  const { products, compare, toggleCompare, add } = useStore();
  const chosen = products.filter((p) => compare.includes(p.id));
  return (
    <div className="section compare-page">
      <div className="page-heading">
        <span className="eyebrow">SIDE BY SIDE, LITTLE BY LITTLE</span>
        <h1>
          Which wonder <em>feels right?</em>
        </h1>
        <p>Compare up to three favourites and find their kind of play.</p>
      </div>
      {!chosen.length ? (
        <Empty
          icon={<Scale size={38} />}
          title="A little comparison can help."
          text="Use Compare on a product card to bring your options together."
          action={
            <Link to="/shop" className="button green">
              Find a few favourites
            </Link>
          }
        />
      ) : (
        <div
          className="compare-grid"
          style={{
            gridTemplateColumns: `repeat(${chosen.length},minmax(0,1fr))`,
          }}
        >
          {chosen.map((p) => (
            <article key={p.id}>
              <button
                className="icon-button compare-remove"
                onClick={() => toggleCompare(p.id)}
                aria-label={`Remove ${p.name}`}
              >
                <X size={18} />
              </button>
              <img src={p.image} alt={p.name} style={{ background: p.color }} />
              <h2>{p.name}</h2>
              <strong>{money(p.price)}</strong>
              <dl>
                <dt>Suggested age</dt>
                <dd>{age(p.ageMin)}</dd>
                <dt>A little time</dt>
                <dd>{p.minutes} minutes</dd>
                <dt>Grown-up help</dt>
                <dd>{p.help}</dd>
                <dt>Skills to practise</dt>
                <dd>{p.skills.join(", ")}</dd>
                <dt>Materials</dt>
                <dd>{p.materials}</dd>
              </dl>
              <button
                className="button green wide"
                onClick={() => add(p)}
                disabled={!p.stock}
              >
                Add to my bag
              </button>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
export function GiftFinder() {
  const { products } = useStore();
  const [step, setStep] = useState(0),
    [years, setYears] = useState(5),
    [interest, setInterest] = useState(""),
    [budget, setBudget] = useState(100000);
  const results = products.filter(
    (p) =>
      p.ageMin <= years * 12 &&
      p.ageMax >= years * 12 &&
      p.price <= budget &&
      p.stock > 0 &&
      (!interest || p.category === interest),
  );
  return (
    <div className="gift-finder-page">
      <div className="section">
        <div className="breadcrumbs">
          <Link to="/">Home</Link>
          <span>/</span>Little gift finder
        </div>
        <div className="finder-top">
          <span className="eyebrow">
            <Gift size={16} /> LET'S FIND THEIR LITTLE WONDER
          </span>
          <h1>
            A little thought.
            <br />
            <em>A big happy face.</em>
          </h1>
          <p>
            No guesswork. Just a few clues about your favourite little human.
          </p>
        </div>
        <div
          className="quiz-progress"
          aria-label={`Step ${Math.min(step + 1, 3)} of 3`}
        >
          {["Their age", "Their little spark", "Your budget"].map(
            (label, i) => (
              <span key={label} className={step >= i ? "active" : ""}>
                <i>{step > i ? <Check size={14} /> : i + 1}</i>
                {label}
              </span>
            ),
          )}
        </div>
        {step < 3 ? (
          <div className="quiz-card">
            <Sun className="quiz-sun" />
            <h2>
              {
                [
                  "How old is your little one?",
                  "What lights up their imagination?",
                  "What feels like a happy budget?",
                ][step]
              }
            </h2>
            <p>
              {
                [
                  "We’ll only suggest activities within their recommended age range.",
                  "Follow their curiosity. There are no wrong answers here.",
                  "A thoughtful gift comes in all sorts of sizes.",
                ][step]
              }
            </p>
            {step === 0 ? (
              <div className="quiz-options ages">
                {[3, 4, 5, 6, 7, 8, 9, 10].map((n) => (
                  <button
                    className={years === n ? "selected" : ""}
                    onClick={() => setYears(n)}
                    key={n}
                  >
                    <b>{n}</b>
                    <span>years</span>
                  </button>
                ))}
              </div>
            ) : step === 1 ? (
              <div className="quiz-options interests">
                {["", ...categories].map((c) => (
                  <button
                    key={c}
                    className={interest === c ? "selected" : ""}
                    onClick={() => setInterest(c)}
                  >
                    {c || "A little bit of everything"}
                    {interest === c && <Check size={16} />}
                  </button>
                ))}
              </div>
            ) : (
              <div className="quiz-options budgets">
                {[50000, 80000, 100000, 200000].map((n) => (
                  <button
                    key={n}
                    className={budget === n ? "selected" : ""}
                    onClick={() => setBudget(n)}
                  >
                    Up to <b>{money(n)}</b>
                  </button>
                ))}
              </div>
            )}
            <div className="quiz-actions">
              {step > 0 ? (
                <button
                  className="text-button"
                  onClick={() => setStep(step - 1)}
                >
                  Go back a little
                </button>
              ) : (
                <span />
              )}
              <button
                className="button green"
                onClick={() => setStep(step + 1)}
              >
                {step === 2 ? "Find their little wonder" : "A little closer"}
              </button>
            </div>
          </div>
        ) : (
          <div className="quiz-results">
            <div className="section-heading">
              <div>
                <h2>
                  {results.length
                    ? "A little joy, picked for them."
                    : "Let’s leave a little more room."}
                </h2>
                <p>
                  For age {years}, within {money(budget)}
                  {interest ? `, with a love of ${interest.toLowerCase()}` : ""}
                  .
                </p>
              </div>
              <button className="button outline" onClick={() => setStep(0)}>
                Try another little adventure
              </button>
            </div>
            {results.length ? (
              <div className="product-grid">
                {results.map((p) => (
                  <div key={p.id}>
                    <span className="match-label">
                      <Check size={14} />
                      Age, budget and curiosity: a match
                    </span>
                    <ProductCard product={p} />
                  </div>
                ))}
              </div>
            ) : (
              <Empty
                title="No exact match on our shelf just yet."
                text="Try a different interest or budget. We’ll keep their age guidance in place."
                action={
                  <button className="button green" onClick={() => setStep(1)}>
                    Explore another interest
                  </button>
                }
              />
            )}
          </div>
        )}
      </div>
    </div>
  );
}
