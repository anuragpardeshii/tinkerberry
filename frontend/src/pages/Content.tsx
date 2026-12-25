import { useState, type FormEvent } from "react";
import { Link, useParams } from "react-router-dom";
import { Sun, Heart, Hand, Mail, Gift, Check } from "lucide-react";
import { api } from "../types";
import { Spark } from "../components/UI";

export function Story() {
  return (
    <>
      <section className="story-hero section">
        <div>
          <span className="eyebrow">OUR LITTLE STORY</span>
          <h1>
            Because a little play
            <br />
            <em>can mean a lot.</em>
          </h1>
          <p className="large-copy">
            That look when a puzzle finally fits. The proud little “I made it!”
            The rocket that’s also, somehow, a dinosaur house.
          </p>
          <p>
            That’s the world we’re building Tinkerberry for. A thoughtful toy
            box that makes space for curiosity, creativity and a child’s
            wonderfully unique way of seeing things.
          </p>
          <Link to="/shop" className="button green">
            Come and explore
          </Link>
        </div>
        <img
          src="/art/hero.svg"
          alt="Our curious dinosaur making something wonderful"
        />
      </section>
      <section className="story-manifesto">
        <div className="section">
          <Spark />
          <span className="eyebrow">A FEW THINGS WE BELIEVE</span>
          <h2>
            Leave room for <em>“what if?”</em>
          </h2>
          <div className="manifesto-grid">
            <article>
              <Hand />
              <h3>Let little hands lead.</h3>
              <p>
                Start with a simple invitation. Then step back a little and see
                where their ideas go.
              </p>
            </article>
            <article>
              <Heart />
              <h3>Celebrate the trying.</h3>
              <p>
                A wonky tower and a surprising colour are part of the story. The
                process is the good bit.
              </p>
            </article>
            <article>
              <Sun />
              <h3>Make everyday space for play.</h3>
              <p>
                A kitchen table, a quiet corner, ten spare minutes. Wonder
                doesn’t need a special occasion.
              </p>
            </article>
          </div>
        </div>
      </section>
      <div className="section story-disclosure">
        <h2>A brand taking its first little steps.</h2>
        <p>
          Tinkerberry is a working concept for a new educational-toy brand. The
          products and packaging in this store are original sample concepts.
          We’re building the shopping and studio experience before a real
          assortment launches. No orders in this preview are charged or
          dispatched.
        </p>
        <Link to="/about-preview" className="underlined-link">
          What you can try in this preview
        </Link>
      </div>
    </>
  );
}
export function Contact({ bulk = false }: { bulk?: boolean }) {
  const [name, setName] = useState(""),
    [email, setEmail] = useState(""),
    [message, setMessage] = useState(""),
    [busy, setBusy] = useState(false),
    [success, setSuccess] = useState(false),
    [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await api("/enquiries", {
        method: "POST",
        body: JSON.stringify({
          name,
          email,
          message,
          kind: bulk ? "bulk" : "support",
        }),
      });
      setSuccess(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <div className="section contact-page">
      <div>
        <span className="eyebrow">
          {bulk
            ? "MORE LITTLE HANDS. MORE LITTLE WONDERS."
            : "A LITTLE HELP IS ALWAYS HERE"}
        </span>
        <h1>
          {bulk ? "Make it a little " : "Let’s have a little "}
          <em>{bulk ? "celebration." : "hello."}</em>
        </h1>
        <p>
          {bulk
            ? "Classrooms, birthday parties and thoughtful team gifts. Tell us what you have in mind, and help us shape our bulk-gifting offering."
            : "A product question, a little suggestion, or something that needs a helping hand? Leave a note for the Tinkerberry team."}
        </p>
        <div className="contact-illustration">
          {bulk ? <Gift size={70} /> : <Mail size={70} />}
          <Sun />
          <Heart />
        </div>
        <p className="concept-note">
          Preview note: messages are saved in the admin studio. Automated email
          replies and real fulfilment are not connected yet.
        </p>
      </div>
      {success ? (
        <div className="contact-success" role="status">
          <Check size={45} />
          <h2>Your little note is safe with us.</h2>
          <p>
            It’s been saved in the studio inbox. Thank you for helping shape
            this little world.
          </p>
          <button
            className="button outline"
            onClick={() => {
              setSuccess(false);
              setMessage("");
            }}
          >
            Write another note
          </button>
        </div>
      ) : (
        <form className="contact-form" onSubmit={submit}>
          <h2>
            {bulk
              ? "Tell us about your little occasion."
              : "What’s on your mind?"}
          </h2>
          <label className="field">
            Your name
            <input
              required
              minLength={2}
              maxLength={100}
              value={name}
              onChange={(e) => setName(e.target.value)}
              autoComplete="name"
            />
          </label>
          <label className="field">
            Email address
            <input
              required
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              autoComplete="email"
            />
          </label>
          <label className="field">
            {bulk
              ? "Occasion, quantity and a little detail"
              : "Your little note"}
            <textarea
              required
              minLength={10}
              maxLength={2000}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder={
                bulk
                  ? "We’re planning a birthday for 20 little explorers…"
                  : "Hello Tinkerberry…"
              }
            />
          </label>
          {error && (
            <p className="form-error" role="alert">
              {error}
            </p>
          )}
          <button className="button green wide" disabled={busy}>
            {busy ? "Saving your note…" : "Send a little hello"}
          </button>
          <small>We’ll only use these details to manage your enquiry.</small>
        </form>
      )}
    </div>
  );
}
const articles: Record<
  string,
  { title: string; intro: string; parts: [string, string][] }
> = {
  "rainy-day": {
    title: "Rainy outside. A whole world inside.",
    intro:
      "You don’t need a cupboard full of supplies to turn a quiet afternoon into a little adventure. Start with what’s already around you.",
    parts: [
      [
        "Build a tiny neighbourhood",
        "Bring out blocks, empty boxes and a few favourite toys. Ask one question: who lives here? Let your little architect decide what comes next.",
      ],
      [
        "Give a cardboard box a new job",
        "A rocket, a shop counter, a creature’s cosy home. Offer crayons and age-appropriate materials, then follow their story rather than a finished picture.",
      ],
      [
        "Make a colour hunt",
        "Choose a colour and find five things around the room that match. Older children can create a collage; younger ones can sort and describe what they find.",
      ],
      [
        "Create a little postcard",
        "Draw an imaginary place and tell someone about it. A grown-up can write down a younger child’s words without changing their wonderful ideas.",
      ],
      [
        "Leave something unfinished",
        "Keep a little space for tomorrow. A half-built world is an invitation to return, change the story and try again.",
      ],
    ],
  },
  "growing-makers": {
    title: "Why the making matters more.",
    intro:
      "Sometimes the best part of a craft is the bit that doesn’t look like the picture on the box. A new colour. A different shape. A question you didn’t expect.",
    parts: [
      [
        "Offer a starting point, not a perfect ending",
        "Try “What could we make with these?” instead of showing a finished piece to copy. A small invitation leaves more room for a child’s own ideas.",
      ],
      [
        "Notice the choices",
        "“You put those colours together” or “You tried another way” keeps attention on the decisions and effort. It gives children something to talk about beyond whether the result looks good.",
      ],
      [
        "Make room for help",
        "Some activities need a grown-up hand, especially with small parts or tools. Help with the tricky bit, then return the creative choices to the child.",
      ],
      [
        "Keep it comfortably small",
        "A short, enjoyable session is enough. If the activity stops being fun, leave it for another time. There’s no deadline for a little imagination.",
      ],
    ],
  },
};
export function Journal() {
  const { slug } = useParams();
  const a = slug ? articles[slug] : null;
  if (slug && !a)
    return (
      <div className="section">
        <h1>That page wandered off.</h1>
        <Link to="/play-journal">Visit the play journal</Link>
      </div>
    );
  return (
    <div className="section journal-page">
      <div className="breadcrumbs">
        <Link to="/">Home</Link>
        <span>/</span>
        <Link to="/play-journal">The play journal</Link>
      </div>
      <span className="eyebrow">SMALL IDEAS FOR HAPPY LITTLE DAYS</span>
      <h1>
        {a ? (
          a.title
        ) : (
          <>
            A little inspiration.
            <br />
            <em>A lot of possibility.</em>
          </>
        )}
      </h1>
      {a ? (
        <article className="article-body">
          <p className="large-copy">{a.intro}</p>
          {a.parts.map(([title, text]) => (
            <section key={title}>
              <h2>{title}</h2>
              <p>{text}</p>
            </section>
          ))}
          <div className="article-note">
            <Heart />
            For activities with tools or small parts, choose materials
            appropriate to the child and supervise as needed.
          </div>
          <Link to="/shop" className="button green">
            Find a little activity
          </Link>
        </article>
      ) : (
        <div className="journal-index">
          {Object.entries(articles).map(([slug, a], i) => (
            <Link to={`/play-journal/${slug}`} key={slug}>
              <div style={{ background: i ? "#e4dcf0" : "#ffdc78" }}>
                {i ? <Sun size={90} /> : <img src="/art/hero.svg" alt="" />}
              </div>
              <span className="eyebrow">PLAY IDEAS</span>
              <h2>{a.title}</h2>
              <p>{a.intro}</p>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
export function Information({
  kind,
}: {
  kind: "privacy" | "shipping-returns" | "about-preview";
}) {
  const data = {
    privacy: {
      title: "Your details, handled thoughtfully.",
      intro:
        "This preview stores only what is needed for the shopping and studio workflows you choose to try.",
      parts: [
        [
          "Orders and enquiries",
          "Demo checkout stores the contact and address details you submit in the store’s database. Use the sample-details button if you do not want to enter personal data. Enquiries and newsletter consent are saved in the studio inbox.",
        ],
        [
          "Your browser",
          "Your bag and saved favourites use local storage. Order access tokens are also stored in your browser so someone cannot retrieve an order by guessing its number. Admin sign-in uses an HttpOnly session cookie. There are no advertising trackers.",
        ],
        [
          "Children’s information",
          "The gift finder uses an age preference to filter products. It does not ask for a child’s name, birthday, photograph or account.",
        ],
        [
          "Before a real launch",
          "The business must establish its legal identity, retention schedule, privacy contact and data-request procedure before this preview becomes a live store. Contact the project owner to remove any test data.",
        ],
      ],
    },
    "shipping-returns": {
      title: "A little clarity, from bag to doorstep.",
      intro:
        "This is a concept store. You can explore a complete demo order, but there are no real payments, deliveries or returns.",
      parts: [
        [
          "Delivery in the preview",
          "Checkout demonstrates a ₹79 delivery charge below ₹999 and free delivery from ₹999. Product-page time windows are sample estimates, not confirmed courier availability.",
        ],
        [
          "Gifting",
          "Try gift wrapping for a demo ₹49 fee and add a personal note. Both are recorded with the demo order in the studio.",
        ],
        [
          "Cancellations and returns",
          "The studio can cancel a placed or packing demo order, restoring its stock. It can also record a demo refund after delivery. No bank refund is sent. Returned goods would need inspection before restocking in a live operation.",
        ],
        [
          "Before we open the real toy box",
          "Live delivery, payment, cancellation and returns policies will be confirmed with the actual assortment, courier and business owner. No current purchase obligation is created by a demo order.",
        ],
      ],
    },
    "about-preview": {
      title: "A little world, ready to explore.",
      intro:
        "Tinkerberry is a working brand concept. This application is a functional preview of its customer store and listing-management studio.",
      parts: [
        [
          "Try the customer journey",
          "Browse original sample products, filter by age or curiosity, compare, save favourites, use the gift finder, add to your bag and place a demo order with sample details.",
        ],
        [
          "Try the studio",
          "The local preview includes a demo studio sign-in. Create a draft listing, upload your own photo, set a price and stock, submit for review and publish it. Your changes are saved for the next time you visit.",
        ],
        [
          "Original, illustrative products",
          "Names, descriptions and packaging are sample concepts, not a real inventory for sale. Safety claims, supplier documents and final specifications need verification before launch.",
        ],
        [
          "A real business needs a few more pieces",
          "Live payments, courier integrations, customer email delivery, staff MFA/roles and production infrastructure are not connected. These are documented launch dependencies, not silently simulated services.",
        ],
      ],
    },
  }[kind];
  return (
    <div className="section information-page">
      <span className="eyebrow">GOOD THINGS TO KNOW</span>
      <h1>{data.title}</h1>
      <p className="large-copy">{data.intro}</p>
      {data.parts.map(([title, text]) => (
        <section key={title}>
          <h2>{title}</h2>
          <p>{text}</p>
        </section>
      ))}
      <Link to="/shop" className="button green">
        Back to a little wonder
      </Link>
    </div>
  );
}
