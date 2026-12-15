// Who can open what in the studio. Used by the server hook to refuse pages, and by the layout
// to hide links nobody can use. Shared by server and browser code, so nothing secret here.

export const ROLES = ["creator", "editor", "admin"] as const;
export type Role = (typeof ROLES)[number];

export const ROLE_LABEL: Record<Role, string> = {
	creator: "Creator",
	editor: "Editor",
	admin: "Admin",
};

export const ROLE_HELP: Record<Role, string> = {
	creator: "Posts, YouTube sync, the media library and the media kit.",
	editor: "Everything a creator can do, plus collections, the shop, the newsletter, sponsorships and supporters.",
	admin: "Everything, including the team and settings.",
};

/** "a creator", "an editor", "an admin". */
export const roleWithArticle = (role: Role) => `${/^[aeiou]/i.test(ROLE_LABEL[role]) ? "an" : "a"} ${ROLE_LABEL[role].toLowerCase()}`;

export const isRole = (value: unknown): value is Role => typeof value === "string" && (ROLES as readonly string[]).includes(value);

/** True when `role` is at least `needed`. */
export const atLeast = (role: Role, needed: Role) => ROLES.indexOf(role) >= ROLES.indexOf(needed);

/** The lowest role for each part of the dashboard. Anything not listed is open to every role. */
const AREAS: [prefix: string, role: Role][] = [
	["/team", "admin"],
	["/settings", "admin"],
	["/collections", "editor"],
	["/shop", "editor"],
	["/newsletter", "editor"],
	["/sponsorships", "editor"],
	["/supporters", "editor"],
];

/** The role a path needs. */
export function roleFor(path: string): Role {
	const match = AREAS.find(([prefix]) => path === prefix || path.startsWith(`${prefix}/`));
	return match ? match[1] : "creator";
}

export const canOpen = (role: Role, path: string) => atLeast(role, roleFor(path));
