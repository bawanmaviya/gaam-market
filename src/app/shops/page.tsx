import Link from "next/link";
import { database } from "@/lib/db";
import { dictionary } from "@/lib/locale";

export const dynamic = "force-dynamic";

export default async function Shops() {
  const {users} = await database();
  const shops = await users.find({role: "shop", status: "approved"}, {
    projection: {"details.shopName": 1, "details.category": 1},
  }).sort({"details.shopName": 1, _id: 1}).toArray();
  return <section className="wrap section"><h1>{(await dictionary()).shopTitle}</h1>
    {shops.length === 0 && <p>No approved shops are listed yet.</p>}
    <div className="stack">{shops.map(shop => <article className="panel" key={shop._id.toString()}>
      <h2><Link href={"/shops/" + shop._id}>{shop.details.shopName}</Link></h2>
      <p>{shop.details.category}</p>
    </article>)}</div>
    <Link className="button" href="/become/shop">Register your shop</Link>
  </section>;
}
