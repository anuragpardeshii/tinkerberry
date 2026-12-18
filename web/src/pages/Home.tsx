import { Link } from "react-router-dom";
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
    color: "#f3d8cf",
    art: "paint",
  },
  {
    name: "Little explorers",
    sub: "For all the “but why?”s.",
    icon: Globe,
    color: "#dce8de",
    art: "world",
  },
  {
    name: "Build & discover",
    sub: "Big ideas start small.",
    icon: Blocks,
    color: "#e4ddf0",
    art: "rocket",
  },
  {
    name: "Early learners",
    sub: "Little steps, lovely leaps.",
    icon: Sprout,
    color: "#f4e5bc",
    art: "garden",
  },
  {
    name: "Gift boxes",
    sub: "Happiness, all wrapped up.",
    icon: Gift,
    color: "#e0eaf1",
    art: "gift",
  },
];
export default function Home() {
  const { products, loading, error, refresh } = useStore();
  return (
    <>
      <section className="hero">
        <div className="hero-inner">
          <div className="hero-copy">
            <span className="eyebrow hero-eyebrow">
              <span /> FOR THE WONDER IN EVERY CHILD
            </span>
            <h1>
              Small hands.
              <br />
              <span>
                Wild <em>imaginations.</em>
              </span>
            </h1>
            <p>
              Thoughtful toys, crafty little adventures and
              <br className="desktop-break" /> a thousand ways to say{" "}
              <strong>“I made this!”</strong>
            </p>
            <div className="hero-buttons">
              <Link to="/shop" className="button green">
                Explore the toy box <ShoppingFlower />
              </Link>
              <Link to="/gift-finder" className="hero-secondary">
                <Gift size={19} /> Find their happy little gift
              </Link>
            </div>
            <div className="hero-note">
              <span className="note-stroke" aria-hidden="true">
                ⌁
              </span>
              Less scrolling. More making.
              <span className="little-heart">♡</span>
            </div>
          </div>
          <div className="hero-picture">
            <img
              src="/art/hero.svg"
              alt="A friendly green dinosaur paints beside a handmade rocket, a stack of books and a little planet."
              fetchPriority="high"
            />
            <div className="hero-sticker">
              <Sun size={23} />
              <span>
                100%
                <br />
                <b>
                  powered
                  <br />
                  by curiosity
                </b>
              </span>
            </div>
            <div className="hero-label">
              <span>
                hello, little
                <br />
                possibilities!
              </span>
              <i>✧</i>
            </div>
          </div>
        </div>
        <div className="hero-scallop" />
      </section>
      <TrustStrip />
      <section className="section collections-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">FOLLOW THEIR LITTLE SPARK</span>
            <h2>
              What shall we <em>discover today?</em>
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
              <h3>{name}</h3>
              <p>{sub}</p>
            </Link>
          ))}
        </div>
      </section>
      <section className="section favourites-section">
        <div className="section-heading">
          <div>
            <span className="eyebrow">BIG JOY IN LITTLE BOXES</span>
            <h2>
              A few of our <em>favourite things.</em>
              <Spark />
            </h2>
          </div>
          <Link to="/shop" className="button outline">
            Meet the whole toy box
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
            A gift as wonderfully
            <br />
            <em>unique as they are.</em>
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
function ShoppingFlower() {
  return (
    <span className="button-flower" aria-hidden="true">
      <Flower2 size={19} />
    </span>
  );
}
