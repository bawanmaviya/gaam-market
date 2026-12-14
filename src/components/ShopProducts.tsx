import { ObjectId, type WithId } from "mongodb";
import { database, type Product } from "@/lib/db";
import { ActionForm } from "./ActionForm";
import { displayPrice } from "@/lib/product";

function ProductForm({product}: {product?: WithId<Product>}) {
  return <ActionForm command="save-product" button={product ? "Save product" : "Add product"}>
    <input type="hidden" name="id" value={(product?._id ?? new ObjectId()).toString()} />
    <input type="hidden" name="version" value={product?.version ?? 0} />
    <label>Product name<input name="name" required maxLength={100} defaultValue={product?.name} /></label>
    <label>Unit or pack size<input name="unit" placeholder="e.g. 1 kg" required maxLength={40} defaultValue={product?.unit} /></label>
    <label>Price (₹)<input name="price" type="number" inputMode="decimal" min="0.01" max="9999999.99" step="0.01" required defaultValue={product && (product.pricePaise / 100).toFixed(2)} /></label>
    <label>Availability<select name="availability" defaultValue={product?.availability ?? "available"}>
      <option value="available">Available</option><option value="unavailable">Unavailable</option>
    </select></label>
  </ActionForm>;
}

export async function ShopProducts({shopId}: {shopId: ObjectId}) {
  const {products} = await database();
  const items = await products.find({shopId}).sort({name: 1, _id: 1}).toArray();
  return <>
    <details className="panel" open={!items.length}><summary>Add a product</summary><ProductForm /></details>
    {items.length === 0 && <p>Your catalogue is empty. Add your first product above.</p>}
    {items.map(item => <details className="panel" key={item._id.toString()}>
      <summary>{item.name} · {displayPrice(item.pricePaise)} / {item.unit} · {item.availability}</summary>
      <ProductForm product={item} />
    </details>)}
  </>;
}
