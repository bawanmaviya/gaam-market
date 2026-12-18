import { ObjectId } from "mongodb";
import { notFound } from "next/navigation";
import Link from "next/link";
import { database } from "@/lib/db";
import { displayPrice } from "@/lib/product";
import { QuantityForm } from "@/components/OrderViews";
import { currentUser } from "@/lib/session";

export default async function Catalogue({params}: {params: Promise<{shopId: string}>}) {
  const {shopId} = await params;
  if (!/^[a-f\d]{24}$/i.test(shopId)) notFound();
  const id = new ObjectId(shopId);
  const {users, products, orders} = await database();
  const user = await currentUser();
  const cart = user?.role === "customer" ? await orders.findOne({customerId:user._id,status:"cart"}) : null;
  const shop = await users.findOne({_id: id, role: "shop", status: "approved"}, {projection: {"details.shopName": 1, "details.description": 1}});
  if (!shop) notFound();
  const items = await products.find({shopId: id}).sort({name: 1, _id: 1}).toArray();
  return <section className="wrap section">
    <Link href="/shops">All shops</Link><h1>{shop.details.shopName}</h1><p>{shop.details.description}</p>
    {!user && <Link href="/login">Sign in to order</Link>}
    {cart && <Link href="/customer/cart">{cart.shopId.equals(id) ? "View cart" : "Finish or clear your other shop cart first"}</Link>}
    {items.length === 0 && <p>This shop hasn’t listed any products yet.</p>}
    <div className="stack">{items.map(item => <article className="panel" key={item._id.toString()}>
      <h2>{item.name}</h2><p>{displayPrice(item.pricePaise)} / {item.unit}</p>
      <p>{item.availability === "available" ? "Available" : "Currently unavailable"}</p>
      {user?.role==="customer" && user.status==="approved" && item.availability==="available" && (!cart || cart.shopId.equals(id)) &&
        <QuantityForm shopId={shopId} productId={item._id.toString()} cartId={cart?._id.toString() ?? ""} version={cart?.version ?? 0} quantity={cart?.lines.find(l=>l.productId.equals(item._id))?.quantity ?? 0}/>}
    </article>)}</div>
  </section>;
}
