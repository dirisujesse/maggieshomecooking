import type { OrderStatus, PostWithMedia, Product } from "@maggies/core";

export function postStatus(post: PostWithMedia): { label: string; tone: string } {
  const needsRecipe = (post.video || post.shorts.length > 0) && !post.recipe;
  if (needsRecipe && post.status !== "scheduled") return { label: "Needs recipe", tone: "chip--tomato" };
  if (post.status === "published") return { label: "Published", tone: "chip--green" };
  if (post.status === "scheduled") return { label: "Scheduled", tone: "chip--blue" };
  return { label: "Draft", tone: "" };
}

export function PostStatusChip({ post }: { post: PostWithMedia }) {
  const { label, tone } = postStatus(post);
  return <span className={`chip ${tone}`}>{label}</span>;
}

const ORDER: Record<OrderStatus, { label: string; tone: string }> = {
  to_ship: { label: "To ship", tone: "chip--pepper" },
  shipped: { label: "Shipped", tone: "chip--blue" },
  delivered: { label: "Delivered", tone: "chip--green" },
  cancelled: { label: "Cancelled", tone: "" },
};

export function OrderStatusChip({ status }: { status: OrderStatus }) {
  const s = ORDER[status];
  return <span className={`chip ${s.tone}`}>{s.label}</span>;
}

export const LOW_STOCK = 5;

export function ProductStatusChip({ product }: { product: Product }) {
  if (product.status === "coming_soon")
    return (
      <span className="chip">
        Coming soon{product.waitlistCount ? ` · ${product.waitlistCount} waiting` : ""}
      </span>
    );
  if (product.status === "hidden") return <span className="chip">Hidden</span>;
  // The site can't sell it until it has a price, so say so instead of "On sale".
  if (product.priceKobo == null) return <span className="chip chip--pepper">Needs a price</span>;
  if (product.stock === 0) return <span className="chip chip--tomato">Sold out</span>;
  if (product.stock != null && product.stock <= LOW_STOCK) return <span className="chip chip--pepper">Low stock</span>;
  return <span className="chip chip--green">On sale</span>;
}
