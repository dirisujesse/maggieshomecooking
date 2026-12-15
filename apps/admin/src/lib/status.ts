import type { OrderStatus, PostWithMedia, Product } from "@maggies/core";

export function postStatus(post: PostWithMedia): { label: string; tone: string } {
	const needsRecipe = (post.video || post.shorts.length > 0) && !post.recipe;
	if (needsRecipe && post.status !== "scheduled") return { label: "Needs recipe", tone: "chip--tomato" };
	if (post.status === "published") return { label: "Published", tone: "chip--green" };
	if (post.status === "scheduled") return { label: "Scheduled", tone: "chip--blue" };
	return { label: "Draft", tone: "" };
}

export const ORDER_STATUS: Record<OrderStatus, { label: string; tone: string }> = {
	to_ship: { label: "To ship", tone: "chip--pepper" },
	shipped: { label: "Shipped", tone: "chip--blue" },
	delivered: { label: "Delivered", tone: "chip--green" },
	cancelled: { label: "Cancelled", tone: "" },
};

export const LOW_STOCK = 5;

export function productStatus(product: Product): { label: string; tone: string } {
	if (product.status === "coming_soon")
		return { label: `Coming soon${product.waitlistCount ? ` · ${product.waitlistCount} waiting` : ""}`, tone: "" };
	if (product.status === "hidden") return { label: "Hidden", tone: "" };
	// The site can't sell it until it has a price, so say so instead of "On sale".
	if (product.priceKobo == null) return { label: "Needs a price", tone: "chip--pepper" };
	if (product.stock === 0) return { label: "Sold out", tone: "chip--tomato" };
	if (product.stock != null && product.stock <= LOW_STOCK) return { label: "Low stock", tone: "chip--pepper" };
	return { label: "On sale", tone: "chip--green" };
}
