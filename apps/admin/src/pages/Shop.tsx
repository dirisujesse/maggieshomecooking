import { useState } from "react";
import { formatDate, formatNaira, PRODUCT_CATEGORIES, type ProductCategory, type ProductStatus } from "@maggies/core";
import { api, type Order, type Product } from "../api";
import { useApp, useLoad } from "../app-context";
import { Dialog } from "../components/Dialog";
import { Icon } from "../components/Icon";
import { OrderStatusChip, ProductStatusChip } from "../components/StatusChip";

interface ProductForm {
  name: string;
  category: ProductCategory;
  price: string;
  stock: string;
  status: ProductStatus;
  options: string;
  imageUrl: string;
  description: string;
  badge: string;
  featured: boolean;
}

const toForm = (p: Product | null): ProductForm => ({
  name: p?.name ?? "",
  category: p?.category ?? "wear",
  price: p?.priceKobo != null ? String(p.priceKobo / 100) : "",
  stock: p?.stock != null ? String(p.stock) : "",
  status: p?.status ?? "coming_soon",
  options: p?.options.join(", ") ?? "",
  imageUrl: p?.imageUrl ?? "",
  description: p?.description ?? "",
  badge: p?.badge ?? "",
  featured: p?.featured ?? false,
});

function ProductDialog({ product, onClose, onSaved }: { product: Product | null; onClose: () => void; onSaved: () => void }) {
  const { notify } = useApp();
  const [form, setForm] = useState(() => toForm(product));
  const [busy, setBusy] = useState(false);
  const set = (changes: Partial<ProductForm>) => setForm((f) => ({ ...f, ...changes }));

  const save = async () => {
    if (!form.name.trim()) return notify("Give the product a name.", "error");
    if (form.status === "on_sale" && !form.price) return notify("Set a price before putting it on sale.", "error");
    const input = {
      name: form.name,
      category: form.category,
      priceKobo: form.price ? Math.round(Number(form.price) * 100) : null,
      stock: form.stock === "" ? null : Number(form.stock),
      status: form.status,
      options: form.options.split(",").map((o) => o.trim()).filter(Boolean),
      imageUrl: form.imageUrl.trim() || null,
      description: form.description,
      badge: form.badge.trim() || null,
      featured: form.featured,
    };
    setBusy(true);
    try {
      if (product) await api.patch(`/products/${product.id}`, input);
      else await api.post("/products", input);
      notify(product ? "Product saved." : "Product added.");
      onSaved();
    } catch (e) {
      notify((e as Error).message, "error");
      setBusy(false);
    }
  };

  return (
    <Dialog title={product ? "Edit product" : "Add product"} onClose={onClose} onSubmit={save} busy={busy} submitLabel={product ? "Save" : "Add product"}>
      <label className="label">
        Name
        <input className="input" autoFocus value={form.name} onChange={(e) => set({ name: e.target.value })} />
      </label>
      <div className="field-grid">
        <label className="label">
          Category
          <select className="select" value={form.category} onChange={(e) => set({ category: e.target.value as ProductCategory })}>
            {PRODUCT_CATEGORIES.map((c) => (
              <option key={c.value} value={c.value}>
                {c.label}
              </option>
            ))}
          </select>
        </label>
        <label className="label">
          Price (₦)
          <input className="input" type="number" min={0} step="any" inputMode="decimal" value={form.price} onChange={(e) => set({ price: e.target.value })} />
        </label>
        <label className="label">
          Stock
          <input
            className="input"
            type="number"
            min={0}
            inputMode="numeric"
            placeholder="Not tracked"
            value={form.stock}
            onChange={(e) => set({ stock: e.target.value })}
          />
        </label>
        <label className="label">
          Status
          <select className="select" value={form.status} onChange={(e) => set({ status: e.target.value as ProductStatus })}>
            <option value="on_sale">On sale</option>
            <option value="coming_soon">Coming soon</option>
            <option value="hidden">Hidden</option>
          </select>
        </label>
      </div>
      <label className="label">
        Options <span className="hint">Comma-separated, e.g. sizes or colours</span>
        <input className="input" value={form.options} onChange={(e) => set({ options: e.target.value })} />
      </label>
      <label className="label">
        Picture
        <input className="input" placeholder="https:// or /media/…" value={form.imageUrl} onChange={(e) => set({ imageUrl: e.target.value })} />
      </label>
      <label className="label">
        Description
        <textarea className="textarea" rows={3} value={form.description} onChange={(e) => set({ description: e.target.value })} />
      </label>
      <div className="field-grid">
        <label className="label">
          Badge <span className="hint">e.g. Best seller</span>
          <input className="input" value={form.badge} onChange={(e) => set({ badge: e.target.value })} />
        </label>
        <label className="check" style={{ alignSelf: "end", minHeight: 42 }}>
          <input type="checkbox" checked={form.featured} onChange={(e) => set({ featured: e.target.checked })} />
          Feature on the home page
        </label>
      </div>
    </Dialog>
  );
}

/** "Shop products" table, used on Shop & orders and on Sponsorships. */
export function ProductsPanel({ title = "Shop products" }: { title?: string }) {
  const { data, error, reload } = useLoad<Product[]>("/products");
  const [editing, setEditing] = useState<Product | "new" | null>(null);

  return (
    <section className="panel grow" style={{ overflow: "hidden" }}>
      <div className="panel__head">
        <h2 className="panel-title">{title}</h2>
        <button type="button" className="btn btn--sm" onClick={() => setEditing("new")}>
          + Add product
        </button>
      </div>
      {error ? (
        <p className="empty error-text">{error}</p>
      ) : !data ? (
        <p className="loading">Loading…</p>
      ) : data.length ? (
        <div className="table-wrap">
          <table className="ad-t" style={{ minWidth: 560 }}>
            <thead>
              <tr>
                <th scope="col" style={{ width: "40%" }}>
                  Product
                </th>
                <th scope="col" style={{ width: "18%" }}>
                  Price
                </th>
                <th scope="col" style={{ width: "16%" }}>
                  Stock
                </th>
                <th scope="col" style={{ width: "26%" }}>
                  Status
                </th>
              </tr>
            </thead>
            <tbody>
              {data.map((product) => (
                <tr key={product.id}>
                  <th scope="row">
                    <button type="button" className="row-link" onClick={() => setEditing(product)}>
                      {product.name}
                    </button>
                  </th>
                  <td className="num">{formatNaira(product.priceKobo, "Not set")}</td>
                  <td className="num">{product.stock ?? <span className="muted">—</span>}</td>
                  <td>
                    <ProductStatusChip product={product} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <p className="empty">No products yet.</p>
      )}
      {editing && (
        <ProductDialog
          product={editing === "new" ? null : editing}
          onClose={() => setEditing(null)}
          onSaved={() => {
            setEditing(null);
            reload();
          }}
        />
      )}
    </section>
  );
}

export function Shop() {
  const { siteUrl } = useApp();
  const { data: orders, error } = useLoad<Order[]>("/orders");

  return (
    <>
      <div className="page-head">
        <div className="page-head__titles">
          <h1 className="page-title">Shop &amp; orders</h1>
          <span className="page-sub">Products on the site, and the orders that come in for them.</span>
        </div>
        <div className="actions">
          <a className="btn" href={siteUrl("/shop")} target="_blank" rel="noreferrer">
            <Icon name="eye" />
            View shop
          </a>
        </div>
      </div>

      <ProductsPanel />

      <section className="panel" style={{ overflow: "hidden" }}>
        <div className="panel__head">
          <h2 className="panel-title">Orders</h2>
        </div>
        {error ? (
          <p className="empty error-text">{error}</p>
        ) : !orders ? (
          <p className="loading">Loading…</p>
        ) : orders.length ? (
          <div className="table-wrap">
            <table className="ad-t" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th scope="col">Order</th>
                  <th scope="col">Date</th>
                  <th scope="col">Customer</th>
                  <th scope="col">Items</th>
                  <th scope="col">Total</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order) => (
                  <tr key={order.id}>
                    <td className="num">#{String(order.number).padStart(4, "0")}</td>
                    <td className="num">{formatDate(order.createdAt)}</td>
                    <td>
                      {order.customerName ?? "—"}
                      {order.customerEmail && (
                        <>
                          <br />
                          <a href={`mailto:${order.customerEmail}`} className="muted small">
                            {order.customerEmail}
                          </a>
                        </>
                      )}
                    </td>
                    <td>{order.items.map((i) => `${i.name}${i.option ? ` (${i.option})` : ""} × ${i.quantity}`).join(", ")}</td>
                    <td className="num">{formatNaira(order.totalKobo)}</td>
                    <td>
                      <OrderStatusChip status={order.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">No orders yet. Checkout on the website isn’t switched on, so orders will start once a payment provider is connected.</p>
        )}
      </section>
    </>
  );
}
