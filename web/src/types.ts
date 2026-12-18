export interface Product {
  id: string;
  name: string;
  slug: string;
  sku: string;
  category: string;
  tagline: string;
  description: string;
  price: number;
  mrp: number;
  ageMin: number;
  ageMax: number;
  minutes: number;
  help: string;
  image: string;
  color: string;
  badge: string;
  skills: string[];
  contents: string[];
  steps: string[];
  warning: string;
  materials: string;
  featured: boolean;
  stock: number;
  status: string;
  revision: number;
  updatedAt: string;
}
export interface Customer {
  name: string;
  email: string;
  phone: string;
  address: string;
  city: string;
  pincode: string;
}
export interface OrderLine {
  productId: string;
  name: string;
  sku: string;
  image: string;
  price: number;
  quantity: number;
}
export interface Order {
  id: string;
  number: string;
  customer: Customer;
  lines: OrderLine[];
  subtotal: number;
  shipping: number;
  giftFee: number;
  total: number;
  currency: string;
  giftMessage: string;
  status: string;
  paymentStatus: string;
  demo: boolean;
  tracking: string;
  createdAt: string;
  timeline: { status: string; at: string }[];
}
export const categories = [
  "Art & craft",
  "Little explorers",
  "Build & discover",
  "Early learners",
  "Gift boxes",
];
export const money = (value: number) =>
  new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(value / 100);
export const age = (months: number) => `${months / 12}+ years`;
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const headers = new Headers(init.headers);
  if (init.body && !(init.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const response = await fetch(`/api/v1${path}`, {
    ...init,
    headers,
    credentials: "same-origin",
  });
  const body = await response
    .json()
    .catch(() => ({ error: "The server could not complete your request." }));
  if (!response.ok)
    throw new Error(body.error || "Something went wrong. Please try again.");
  return body;
}
