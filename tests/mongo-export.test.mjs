import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
const script = readFileSync(
  new URL("../scripts/export-mongo.js", import.meta.url),
  "utf8",
);
function exportRecord(record) {
  let output;
  runInNewContext(script, {
    Date,
    process: { env: {} },
    db: {
      getSiblingDB(name) {
        assert.equal(name, "tinkerberry");
        return {
          getCollection(collection) {
            return {
              find: () => ({
                toArray: () => (collection === "products" ? [record] : []),
              }),
            };
          },
        };
      },
    },
    print(value) {
      output = JSON.parse(value);
    },
  });
  return output;
}
test("Mongo export normalizes nested BSON money, IDs and dates", () => {
  const money = { _bsontype: "Long", toString: () => "59900" };
  const output = exportRecord({
    _id: { _bsontype: "ObjectId", toHexString: () => "example-id" },
    price: money,
    live: { price: money, skills: ["Making"] },
    updatedAt: new Date("2026-12-18T12:00:00Z"),
  });
  assert.equal(output.version, 1);
  assert.deepEqual(output.products, [
    {
      _id: "example-id",
      price: 59900,
      live: { price: 59900, skills: ["Making"] },
      updatedAt: "2026-12-18T12:00:00.000Z",
    },
  ]);
});
test("Mongo export refuses lossy numeric conversion", () => {
  assert.throws(
    () =>
      exportRecord({
        price: { _bsontype: "Long", toString: () => "9223372036854775807" },
      }),
    /Unsafe numeric value/,
  );
});
