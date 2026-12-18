import { useState, type FormEvent } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  Flower2,
  Globe,
  Blocks,
  Sprout,
  Gift,
  Sun,
  Heart,
  Hand,
  Smile,
  ArrowUpRight,
  ArrowRight,
} from "lucide-react";
import { useStore } from "../store";
import {
  ProductCard,
  TrustStrip,
  Spark,
  Loading,
  Empty,
} from "../components/UI";
const collectionTiles = [
  {
    name: "Art & craft",
    sub: "A little colour. A lot of you.",
    icon: Flower2,
    color: "#ffdfca",
    art: "paint",
  },
  {
    name: "Little explorers",
    sub: "For all the “but why?”s.",
    icon: Globe,
    color: "#c5ead3",
    art: "world",
  },
  {
    name: "Build & discover",
    sub: "Big ideas start small.",
    icon: Blocks,
    color: "#d9c8fa",
    art: "rocket",
  },
  {
    name: "Early learners",
    sub: "Little steps, lovely leaps.",
    icon: Sprout,
    color: "#ffe17a",
    art: "garden",
  },
  {
    name: "Gift boxes",
    sub: "Happiness, all wrapped up.",
    icon: Gift,
    color: "#c4e6f6",
    art: "gift",
  },
];
export default function Home() {
  const { products, loading, error, refresh } = useStore();
  return (
    <>
      <section className="hero wonder-hero">
        <div className="hero-inner">
          <div className="hero-mascot">
            <span className="mascot-note">
              a little messy.
              <br />
              <em>a lot of magic.</em>
              <span aria-hidden="true">↴</span>
            </span>
            <img
              src="/art/hero.svg"
              alt="Our friendly dinosaur making a colourful rocket and dreaming up new adventures."
              fetchPriority="high"
            />
          </div>
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <Sun size={16} /> SMALL HANDS. ENDLESS POSSIBILITIES.
            </span>
            <h1>
              Let their little
              <br />
              ideas grow <em>BIG.</em>
            </h1>
            <p>
              A splash of colour. A spark of curiosity.
              <br />A whole world of <strong>“I made this!”</strong>
            </p>
            <div className="hero-buttons">
              <Link to="/shop" className="button green">
                Open the toy box <ArrowUpRight size={20} />
              </Link>
              <Link to="/gift-finder" className="hero-secondary">
                Not sure where to start? Take the gift quiz{" "}
                <ArrowRight size={16} />
              </Link>
            </div>
            <span className="hero-tiny-note">
              Made for curious kids & their favourite grown-ups.
            </span>
          </div>
          <div className="hero-discovery">
            <span className="discovery-star" aria-hidden="true">
              ✷
            </span>
            <Link
              to="/shop?category=Build%20%26%20discover"
              className="floating-kit kit-rocket"
            >
              <img
                src="/art/rocket.svg"
                alt="Explore build and discover kits"
              />
              <span>3, 2, 1… imagination!</span>
            </Link>
            <Link
              to="/shop?category=Art%20%26%20craft"
              className="floating-kit kit-paint"
            >
              <img
                src="/art/paint.svg"
                alt="Explore colourful art and craft kits"
              />
            </Link>
            <span className="discovery-sticker">
              <Sun size={22} /> MORE PLAY.
              <br />
              MORE HURRAY!
            </span>
          </div>
        </div>
        <div className="hero-scallop" />
      </section>
      <PlayFinder />
      <TrustStrip />
      <section className="section favourites-section reference-shelf">
        <div className="section-heading">
          <div>
            <span className="eyebrow">THE GOOD STUFF</span>
            <h2>
              Little boxes.
              <br />
              <em>Big favourites.</em>
              <Spark />
            </h2>
          </div>
          <p>Meet the make-it, build-it, can’t-put-it-down kind of play.</p>
          <Link to="/shop" className="button coral">
            Shop all wonders <ArrowRight size={16} />
          </Link>
        </div>
        {loading ? (
          <Loading />
        ) : error ? (
          <Empty
            title="The toy shelf is taking a moment"
            text={error}
            action={
              <button className="button green" onClick={() => void refresh()}>
                Try again
              </button>
            }
          />
        ) : (
          <div className="product-grid">
            {products
              .filter((p) => p.featured)
              .slice(0, 4)
              .map((p) => (
                <ProductCard key={p.id} product={p} />
              ))}
          </div>
        )}
      </section>
      <section className="section collections-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FOLLOW THEIR LITTLE SPARK</span>
            <h2>
              Pick a world. <em>Jump right in.</em>
            </h2>
          </div>
          <p>
            There’s a whole world
            <br />
            waiting in the toy box.
          </p>
        </div>
        <div className="collection-grid">
          {collectionTiles.map(({ name, sub, icon: Icon, color, art }) => (
            <Link
              to={`/shop?category=${encodeURIComponent(name)}`}
              className="collection-tile"
              key={name}
            >
              <div className="collection-arch" style={{ background: color }}>
                <img src={`/art/${art}.svg`} alt="" loading="lazy" />
                <span className="collection-icon">
                  <Icon size={22} />
                </span>
              </div>
              <div className="collection-caption">
                <h3>{name}</h3>
                <p>{sub}</p>
                <ArrowUpRight size={18} />
              </div>
            </Link>
          ))}
        </div>
      </section>
      <section className="gift-banner section">
        <div className="gift-drawing">
          <img
            src="/art/gift.svg"
            alt="An illustrated Tinkerberry gift box"
            loading="lazy"
          />
          <span className="gift-confetti one">✦</span>
          <span className="gift-confetti two">✳</span>
          <span className="gift-confetti three">✧</span>
        </div>
        <div className="gift-copy">
          <span className="eyebrow">A LITTLE HELP FINDING THE PERFECT ONE</span>
          <h2>
            Little person.
            <br />
            <em>Very big personality.</em>
          </h2>
          <p>
            A few little questions. A whole lot of thoughtful ideas.
            <br />
            Let’s find the thing that makes their eyes light up.
          </p>
          <Link to="/gift-finder" className="button green">
            <Gift size={18} /> Find their little wonder
          </Link>
        </div>
        <div className="gift-note">
          For birthdays,
          <br />
          just-because days,
          <br />
          and all the in-betweens.
          <Heart size={24} />
        </div>
      </section>
      <section className="section play-values">
        <div className="values-title">
          <span className="eyebrow">PLAY IS A PRETTY BIG DEAL</span>
          <h2>
            More than a toy.
            <br />
            <em>A little possibility.</em>
          </h2>
          <p>
            We believe the best play starts with a curious mind, a pair of
            little hands, and room to explore.
          </p>
          <Link to="/our-story" className="underlined-link">
            Our little philosophy
          </Link>
        </div>
        <div className="value-notes">
          <article className="value-note note-yellow">
            <Hand />
            <h3>Made to be hands-on</h3>
            <p>
              Real making. Real trying.
              <br />
              Real “look what I did!” moments.
            </p>
            <span aria-hidden="true">✳</span>
          </article>
          <article className="value-note note-pink">
            <Smile />
            <h3>Room to be themselves</h3>
            <p>
              No perfect way to play.
              <br />
              Just their wonderfully unique way.
            </p>
            <span aria-hidden="true">♡</span>
          </article>
        </div>
      </section>
      <section className="journal-section">
        <div className="section">
          <div className="section-heading">
            <div>
              <span className="eyebrow">NOTES FROM OUR LITTLE WORLD</span>
              <h2>
                A little inspiration <em>for playtime.</em>
              </h2>
            </div>
            <Link to="/play-journal" className="underlined-link">
              Visit the play journal
            </Link>
          </div>
          <div className="journal-grid">
            <Link to="/play-journal/rainy-day" className="journal-card">
              <div className="journal-art journal-yellow">
                <img
                  src="/art/hero.svg"
                  alt="A dinosaur enjoying a creative afternoon"
                  loading="lazy"
                />
                <span className="journal-label">THE EVERYDAY ADVENTURE</span>
              </div>
              <div>
                <span className="eyebrow">PLAY IDEAS · 3 MIN READ</span>
                <h3>Rainy outside. A whole world inside.</h3>
                <p>Five small invitations for a big afternoon of play.</p>
              </div>
            </Link>
            <Link to="/play-journal/growing-makers" className="journal-card">
              <div className="journal-art journal-lilac">
                <div className="paper-sheet">
                  <Sun />
                  <span>
                    Make a little.
                    <br />
                    <em>Imagine a lot.</em>
                  </span>
                  <Flower2 />
                </div>
                <span className="journal-label">LITTLE MAKERS CLUB</span>
              </div>
              <div>
                <span className="eyebrow">GROWING TOGETHER · 4 MIN READ</span>
                <h3>Why the making matters more.</h3>
                <p>A gentle reminder to leave a little room for their ideas.</p>
              </div>
            </Link>
          </div>
        </div>
      </section>
      <section className="closing-note">
        <Sun />
        <p>
          Let them be little.
          <br />
          <em>Let their ideas be big.</em>
        </p>
        <span>With a little love, Tinkerberry.</span>
        <Heart />
      </section>
    </>
  );
}
function PlayFinder() {
  const navigate = useNavigate();
  const [age, setAge] = useState("");
  const [interest, setInterest] = useState("");
  function discover(event: FormEvent) {
    event.preventDefault();
    const query = new URLSearchParams();
    if (age) query.set("age", age);
    if (interest) query.set("category", interest);
    navigate(`/shop?${query.toString()}`);
  }
  return (
    <section className="play-finder" aria-label="Find toys for your child">
      <div className="finder-intro">
        <span aria-hidden="true">✳</span>
        <div>
          <span className="eyebrow">A LITTLE SOMETHING JUST FOR THEM</span>
          <h2>
            Meet their next <em>happy thing.</em>
          </h2>
        </div>
      </div>
      <form onSubmit={discover}>
        <label>
          How old is your little explorer?
          <select value={age} onChange={(e) => setAge(e.target.value)}>
            <option value="">All ages</option>
            <option value="3">3–4 years</option>
            <option value="5">5–6 years</option>
            <option value="7">7–8 years</option>
            <option value="9">9+ years</option>
          </select>
        </label>
        <label>
          What lights them up?
          <select
            value={interest}
            onChange={(e) => setInterest(e.target.value)}
          >
            <option value="">A bit of everything</option>
            {collectionTiles.map((c) => (
              <option key={c.name}>{c.name}</option>
            ))}
          </select>
        </label>
        <button className="button green" type="submit">
          Let’s find out <ArrowRight size={18} />
        </button>
      </form>
    </section>
  );
}
