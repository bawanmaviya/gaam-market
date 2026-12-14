import assert from "node:assert/strict";
import { ObjectId } from "mongodb";
import { database, type User } from "../src/server/mongo";
import { env } from "../src/server/environment";
import { CatalogueError, saveProduct } from "../src/server/catalogue";

async function check() {
  const config = env();
  const isolated = config.MONGODB_DB === "gaam_market_test" && config.MONGODB_URI === "mongodb://127.0.0.1:27018";
  if (!isolated && config.MONGODB_DB !== "gaam_market_dev") throw Error("Dedicated test or development database required.");
  const {products} = await database();
  const id = new ObjectId();
  const actor = {_id: new ObjectId(), role: "shop" as const, status: "approved" as const, name: "QA",
    email: "test@example.invalid", location: "", details: {}, reviews: [], version: 1,
    createdAt: new Date(), updatedAt: new Date()} satisfies User & {_id: ObjectId};
  const form = {id: id.toString(), name: "Synthetic catalogue test", unit: "1 kg", price: "39.95", availability: "available", version: "0"};
  const key = {_id: id, shopId: actor._id};
  const conflict = (error: unknown) => error instanceof CatalogueError && error.status === 409;
  try {
    await assert.rejects(saveProduct({...actor, status: "pending"}, form), CatalogueError);
    await assert.rejects(saveProduct({...actor, role: "customer"}, form), CatalogueError);
    await Promise.all([saveProduct(actor, form), saveProduct(actor, form)]);
    assert.equal(await products.countDocuments(key), 1);
    assert.equal((await products.findOne(key))?.pricePaise, 3995);
    const edit = {...form, version: "1", availability: "unavailable"};
    await assert.rejects(saveProduct({...actor, _id: new ObjectId()}, edit), conflict);
    await saveProduct(actor, edit);
    await assert.rejects(saveProduct(actor, edit), conflict);
    assert.equal((await products.findOne(key))?.availability, "unavailable");
  } finally { await products.deleteOne(key); }
  assert.equal(await products.countDocuments(key), 0);
}

check().then(() => {console.log("Catalogue checks passed; fixture removed."); process.exit(0);})
  .catch(error => {console.error("Catalogue check failed:", error instanceof CatalogueError ? error.message : error.name, String(error.stack).split("\n").filter((line: string) => line.includes("check-catalogue.ts")).slice(0, 2).join("\n")); process.exit(1);});
