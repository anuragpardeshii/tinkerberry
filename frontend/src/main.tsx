import React, { Suspense, lazy, useEffect } from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter,
  Routes,
  Route,
  useLocation,
  Link,
} from "react-router-dom";
import { StoreProvider } from "./store";
import { Layout } from "./components/Layout";
import { Empty, Loading } from "./components/UI";
import Home from "./pages/Home";
import { Shop, ProductPage, Compare, GiftFinder } from "./pages/Shop";
import { Checkout, Orders } from "./pages/Checkout";
import { Story, Contact, Journal, Information } from "./pages/Content";
import "./styles.css";
import "./storefront.css";
import "./readability.css";
const Admin = lazy(() => import("./pages/Admin"));
const Dashboard = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.Dashboard })),
);
const AdminProducts = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.AdminProducts })),
);
const ProductEditor = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.ProductEditor })),
);
const AdminOrders = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.AdminOrders })),
);
const AdminInbox = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.AdminInbox })),
);
const AdminActivity = lazy(() =>
  import("./pages/Admin").then((m) => ({ default: m.AdminActivity })),
);
function RouteEffects() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0);
    document.title = pathname.startsWith("/admin")
      ? "Tinkerberry Studio"
      : pathname === "/"
        ? "Tinkerberry · A little world of wonder"
        : `${pathname.split("/").filter(Boolean).pop()?.replaceAll("-", " ")} · Tinkerberry`;
  }, [pathname]);
  return null;
}
class Boundary extends React.Component<
  { children: React.ReactNode },
  { error: boolean }
> {
  state = { error: false };
  static getDerivedStateFromError() {
    return { error: true };
  }
  render() {
    return this.state.error ? (
      <div className="page-shell">
        <Empty
          title="A little hiccup"
          text="Please reload to start fresh."
          action={
            <button className="button green" onClick={() => location.reload()}>
              Reload the toy box
            </button>
          }
        />
      </div>
    ) : (
      this.props.children
    );
  }
}
function App() {
  return (
    <Boundary>
      <BrowserRouter>
        <StoreProvider>
          <RouteEffects />
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route element={<Layout />}>
                <Route index element={<Home />} />
                <Route path="shop" element={<Shop />} />
                <Route path="wishlist" element={<Shop saved />} />
                <Route path="products/:slug" element={<ProductPage />} />
                <Route path="compare" element={<Compare />} />
                <Route path="gift-finder" element={<GiftFinder />} />
                <Route path="checkout" element={<Checkout />} />
                <Route path="orders" element={<Orders />} />
                <Route path="orders/:id" element={<Orders />} />
                <Route path="our-story" element={<Story />} />
                <Route path="support" element={<Contact />} />
                <Route path="bulk-orders" element={<Contact bulk />} />
                <Route path="play-journal" element={<Journal />} />
                <Route path="play-journal/:slug" element={<Journal />} />
                {["privacy", "shipping-returns", "about-preview"].map((p) => (
                  <Route
                    key={p}
                    path={p}
                    element={
                      <Information
                        kind={
                          p as "privacy" | "shipping-returns" | "about-preview"
                        }
                      />
                    }
                  />
                ))}
                <Route
                  path="*"
                  element={
                    <Empty
                      title="A little off the beaten path"
                      text="This page isn’t in our toy box."
                      action={
                        <Link className="button green" to="/">
                          Back to our little world
                        </Link>
                      }
                    />
                  }
                />
              </Route>
              <Route path="admin" element={<Admin />}>
                <Route index element={<Dashboard />} />
                <Route path="products" element={<AdminProducts />} />
                <Route path="products/:id" element={<ProductEditor />} />
                <Route path="orders" element={<AdminOrders />} />
                <Route path="inbox" element={<AdminInbox />} />
                <Route path="activity" element={<AdminActivity />} />
              </Route>
            </Routes>
          </Suspense>
        </StoreProvider>
      </BrowserRouter>
    </Boundary>
  );
}
ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
);
