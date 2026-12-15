export interface Toast {
	message: string;
	tone: "ok" | "error";
}

let timer: ReturnType<typeof setTimeout> | undefined;

export const toast = $state<{ current: Toast | null }>({ current: null });

/** Shows a short message at the bottom of the screen. */
export function notify(message: string, tone: Toast["tone"] = "ok") {
	toast.current = { message, tone };
	clearTimeout(timer);
	timer = setTimeout(() => (toast.current = null), 3500);
}
