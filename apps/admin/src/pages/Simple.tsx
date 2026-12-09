import { Link } from "react-router";
import { formatDate } from "@maggies/core";
import type { Collection } from "../api";
import { useApp, useLoad } from "../app-context";
import { Icon } from "../components/Icon";

function Head({ title, sub, children }: { title: string; sub: string; children?: React.ReactNode }) {
  return (
    <div className="page-head">
      <div className="page-head__titles">
        <h1 className="page-title">{title}</h1>
        <span className="page-sub">{sub}</span>
      </div>
      {children && <div className="actions">{children}</div>}
    </div>
  );
}

const runs = (c: Collection) =>
  c.startsOn ? `${formatDate(`${c.startsOn}T12:00:00Z`)}${c.endsOn ? ` – ${formatDate(`${c.endsOn}T12:00:00Z`)}` : " onwards"}` : "Always on";

export function Collections() {
  const { siteUrl } = useApp();
  const { data, error } = useLoad<Collection[]>("/collections");
  return (
    <>
      <Head title="Collections" sub="How recipes are grouped on the site — series, seasons and themes." />
      <section className="panel" style={{ overflow: "hidden" }}>
        {error ? (
          <p className="empty error-text">{error}</p>
        ) : !data ? (
          <p className="loading">Loading…</p>
        ) : (
          <div className="table-wrap">
            <table className="ad-t" style={{ minWidth: 720 }}>
              <thead>
                <tr>
                  <th scope="col" style={{ width: "30%" }}>
                    Collection
                  </th>
                  <th scope="col">About</th>
                  <th scope="col">Runs</th>
                  <th scope="col" className="right">
                    Posts
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.map((c) => (
                  <tr key={c.slug}>
                    <th scope="row">
                      <a className="row-link" href={siteUrl(`/recipes?collection=${c.slug}`)} target="_blank" rel="noreferrer">
                        {c.name}
                      </a>
                      {c.featured && <span className="chip chip--pepper" style={{ marginLeft: 8 }}>On the home page</span>}
                    </th>
                    <td className="muted">{c.description}</td>
                    <td className="num">{runs(c)}</td>
                    <td className="right">
                      <Link to={`/posts?collection=${c.slug}`} className="panel__link">
                        See posts
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
      <p className="muted small">New collections are added with a database migration for now; each post picks its collection in the editor.</p>
    </>
  );
}

export function MediaLibrary() {
  return (
    <>
      <Head title="Media library" sub="Pictures for posts, products and the shop." />
      <section className="panel panel--pad media-empty">
        <Icon name="image" size={36} />
        <h2 className="panel-title">Uploads aren’t switched on yet</h2>
        <p className="muted">
          For now, add pictures by their web address in the post editor and product settings. Once a Cloudflare R2 bucket is connected,
          uploads will live here.
        </p>
      </section>
    </>
  );
}

interface NewsletterSummary {
  total: number;
  recent: { email: string; source: string; created_at: string }[];
}

export function Newsletter() {
  const { data, error } = useLoad<NewsletterSummary>("/newsletter/summary");
  return (
    <>
      <Head title="Newsletter" sub="People who signed up on the website for new recipes." />
      <div className="stat-grid">
        <div className="stat">
          <span>Subscribers</span>
          <strong>{data ? data.total : "—"}</strong>
          <span className="stat__note">From the sign-up forms on the site</span>
        </div>
      </div>
      <section className="panel" style={{ overflow: "hidden" }}>
        <div className="panel__head">
          <h2 className="panel-title">Latest sign-ups</h2>
        </div>
        {error ? (
          <p className="empty error-text">{error}</p>
        ) : !data ? (
          <p className="loading">Loading…</p>
        ) : data.recent.length ? (
          <div className="table-wrap">
            <table className="ad-t" style={{ minWidth: 520 }}>
              <thead>
                <tr>
                  <th scope="col">Email</th>
                  <th scope="col">Signed up from</th>
                  <th scope="col">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recent.map((s) => (
                  <tr key={s.email}>
                    <td>{s.email}</td>
                    <td className="muted">{s.source}</td>
                    <td className="num">{formatDate(s.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="empty">No sign-ups yet.</p>
        )}
      </section>
    </>
  );
}
