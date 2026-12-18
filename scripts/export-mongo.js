// Run with mongosh while the old API is stopped. Output is PRIVATE data.
// This script only reads MongoDB; it never modifies the source database.
const source = db.getSiblingDB(process.env.MONGODB_DATABASE || "tinkerberry");
function plain(value) {
  if (value === null || value === undefined) return value;
  if (value instanceof Date) return value.toISOString();
  if (value._bsontype === "ObjectId") return value.toHexString();
  if (["Long", "Int32", "Double"].includes(value._bsontype)) {
    const number = Number(value.toString());
    if (!Number.isSafeInteger(number)) {
      throw new Error("Unsafe numeric value in export; source was not changed");
    }
    return number;
  }
  if (Array.isArray(value)) return value.map(plain);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, plain(item)]),
    );
  }
  return value;
}
const archive = { version: 1 };
for (const name of [
  "products",
  "orders",
  "enquiries",
  "audit",
  "stock_movements",
]) {
  archive[name] = source.getCollection(name).find({}).toArray().map(plain);
}
print(JSON.stringify(archive));
