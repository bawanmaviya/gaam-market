import { ObjectId } from "mongodb";
import { notFound } from "next/navigation";
import Link from "next/link";
import { database } from "@/lib/db";
import { displayPrice } from "@/lib/product";

export default async function Catalogue({params}: {params: Promise<{shopId: string}>}) {
  const {shopId} = await params;
  if (!/^[a-f\d]{24}$/i.test(shopId)) notFound();
  const id = new ObjectId(shopId);
  const {users, products} = await database();
  const shop = await users.findOne({_id: id, role: "shop", status: "approved"}, {projection: {"details.shopName": 1, "details.description": 1}});
  if (!shop) notFound();
  const items = await products.find({shopId: id}).sort({name: 1, _id: 1}).toArray();
  return <section className="wrap section">
    <Link href="/shops">All shops</Link><h1>{shop.details.shopName}</h1><p>{shop.details.description}</p>
    {items.length === 0 && <p>This shop hasn’t listed any products yet.</p>}
    <div className="stack">{items.map(item => <article className="panel" key={item._id.toString()}>
      <h2>{item.name}</h2><p>{displayPrice(item.pricePaise)} / {item.unit}</p>
      <p>{item.availability === "available" ? "Available" : "Currently unavailable"}</p>
    </article>)}</div>
  </section>;
}
