import { MongoServerError, ObjectId, type WithId } from "mongodb";
import { z } from "zod";
import { productFields } from "../lib/product";
import { database, type User } from "./mongo";

export class CatalogueError extends Error {
  constructor(message: string, readonly status: number) { super(message); }
}

export async function saveProduct(user: WithId<User>, data: Record<string,string>) {
  if (user.role !== "shop" || user.status !== "approved") throw new CatalogueError("Shop approval required.", 403);
  if (!/^[a-f0-9]{24}$/.test(data.id)) throw new CatalogueError("Invalid product reference.", 400);
  const product = productFields.parse(data);
  const version = z.string().regex(/^\d{1,9}$/).transform(Number).parse(data.version);
  const {products} = await database();
  const key = {_id: new ObjectId(data.id), shopId: user._id};
  const fields = {name: product.name, unit: product.unit, availability: product.availability, pricePaise: product.price};
  const now = new Date();
  if (version === 0) {
    try {
      await products.updateOne(key, {$setOnInsert: {...fields, version: 1, updatedAt: now, createdAt: now}}, {upsert: true});
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        if (await products.findOne(key, {projection: {_id: 1}})) return;
        throw new CatalogueError("Product reference unavailable.", 409);
      }
      throw error;
    }
    return;
  }
  const updated = await products.updateOne({...key, version}, {$set: {...fields, updatedAt: now}, $inc: {version: 1}});
  if (!updated.matchedCount) throw new CatalogueError("The product changed or is unavailable. Reload to continue.", 409);
}
