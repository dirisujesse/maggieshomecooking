import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { formatCount, formatNaira, formatShortDate, greeting, TIME_ZONE } from "@maggies/core";
import { api, type Overview as OverviewData, type PostWithMedia, type QueueItem, type SyncResult } from "../api";
import { useApp, useLoad } from "../app-context";
import { Icon } from "../components/Icon";
import { OrderStatusChip } from "../components/StatusChip";

const longDay = (date: Date | string, withWeekday = true) =>
  new Intl.DateTimeFormat("en-GB", {
    weekday: withWeekday ? "long" : undefined,
    day: "numeric",
    month: "long",
    timeZone: typeof date === "string" ? "UTC" : TIME_ZONE,
  }).format(typeof date === "string" ? new Date(`${date}T12:00:00Z`) : date);

export function useYouTubeSync(onDone: () => void) {
  const { notify, refreshMe } = useApp();
  const [syncing, setSyncing] = useState(false);
  const sync = async () => {
    setSyncing(true);
    try {
      const r = await api.post<SyncResult>("/youtube/sync");
      const found = r.newVideos + r.newShorts;
      notify(
        found
          ? `Found ${r.newVideos} new video${r.newVideos === 1 ? "" : "s"} and ${r.newShorts} new Short${r.newShorts === 1 ? "" : "s"}${r.draftsCreated ? ` · ${r.draftsCreated} draft post${r.draftsCreated === 1 ? "" : "s"} created` : ""}.`
          : "Up to date — nothing new on YouTube.",
      );
      onDone();
      refreshMe();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setSyncing(false);
    }
  };
  return { sync, syncing };
}

/** One row of the "New on YouTube" queue, with the action the design gives it. */
export function QueueRow({ item, onChange }: { item: QueueItem; onChange: () => void }) {
  const { notify, refreshMe, siteUrl } = useApp();
  const navigate = useNavigate();
  const [busy, setBusy] = useState(false);
  const { video } = item;

  const create = async () => {
    setBusy(true);
    try {
      const post = await api.post<PostWithMedia>(`/posts/from-video/${video.youtubeId}`);
      refreshMe();
      navigate(`/posts/${post.id}`);
    } catch (e) {
      notify((e as Error).message, "error");
      setBusy(false);
    }
  };
  const attach = async () => {
    if (!item.post) return;
    setBusy(true);
    try {
      await api.post(`/posts/${item.post.id}/videos`, { youtubeId: video.youtubeId });
      notify(`Added to “${item.post.title}”.`);
      refreshMe();
      onChange();
    } catch (e) {
      notify((e as Error).message, "error");
    } finally {
      setBusy(false);
    }
  };

  return (
    <li className="queue__row">
      {video.thumbnailUrl ? <img src={siteUrl(video.thumbnailUrl)} alt="" className="queue__thumb" /> : <span className="queue__thumb" />}
      <span className="queue__text">
        <strong>{video.title}</strong>
        <span className="muted">
          {video.kind === "short" ? "Short" : "Video"} · {formatShortDate(video.publishedAt)} · {formatCount(video.viewCount)} views
          {item.action === "attach" && item.post ? ` · goes with “${item.post.title}”` : ""}
          {item.action === "edit" ? " · draft post ready" : ""}
        </span>
      </span>
      {item.action === "edit" && item.post && (
        <Link className="btn btn--dark btn--sm" to={`/posts/${item.post.id}`}>
          Finish post
        </Link>
      )}
      {item.action === "create" && (
        <button type="button" className="btn btn--dark btn--sm" onClick={create} disabled={busy}>
          Create post
        </button>
      )}
      {item.action === "attach" && (
        <span className="queue__buttons">
          <button type="button" className="btn btn--sm" onClick={attach} disabled={busy} title={`Add to “${item.post?.title}”`}>
            Add to post
          </button>
          <button type="button" className="btn btn--link btn--sm" onClick={create} disabled={busy}>
            New post
          </button>
        </span>
      )}
    </li>
  );
}

export function Overview() {
  const { data, error, reload } = useLoad<OverviewData>("/overview");
  const { sync, syncing } = useYouTubeSync(reload);

  if (error) return <p className="error-text">{error}</p>;
  if (!data) return <p className="loading">Loading…</p>;
  const { stats } = data;

  return (
    <>
      <div className="page-head page-head--center">
        <div className="page-head__titles">
          <h1 className="page-title">
            {greeting()}, {data.ownerName}
          </h1>
          <span className="page-sub">
            {longDay(new Date())} · next upload {longDay(data.nextUpload)}
          </span>
        </div>
        <div className="actions">
          <button type="button" className="btn" onClick={sync} disabled={syncing}>
            <Icon name="sync" />
            {syncing ? "Syncing…" : "Sync YouTube"}
          </button>
          <Link className="btn btn--primary" to="/posts/new">
            <Icon name="plus" strokeWidth={2.4} />
            New post
          </Link>
        </div>
      </div>

      <div className="stat-grid">
        <div className="stat">
          <span>Videos on the channel</span>
          <strong>{stats.channelVideos != null ? formatCount(stats.channelVideos) : "—"}</strong>
          <span className={`stat__note${stats.withoutPost ? " stat__note--alert" : ""}`}>
            {stats.withoutPost ? `${stats.withoutPost} without a finished post` : "Every video has a post"}
          </span>
        </div>
        <div className="stat">
          <span>Posts published</span>
          <strong>{stats.postsPublished}</strong>
          <span className="stat__note">
            {stats.customPublished} custom · {stats.videoPublished} from videos
          </span>
        </div>
        <div className="stat">
          <span>Shop orders · {new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: TIME_ZONE }).format(new Date())}</span>
          <strong>{stats.ordersThisMonth}</strong>
          <span className="stat__note">{formatNaira(stats.revenueThisMonthKobo)} revenue</span>
        </div>
        <div className="stat">
          <span>Open sponsorship deals</span>
          <strong>{stats.openDeals}</strong>
          <span className="stat__note">{formatNaira(stats.pipelineKobo)} in the pipeline</span>
        </div>
      </div>

      <div className="row">
        <section className="panel grow" style={{ overflow: "hidden" }}>
          <div className="panel__head panel__head--rule">
            <h2 className="panel-title">New on YouTube — turn into posts</h2>
            <Link className="panel__link" to="/youtube">
              See all
            </Link>
          </div>
          {data.queue.length ? (
            <ul className="queue">
              {data.queue.map((item) => (
                <QueueRow key={item.video.youtubeId} item={item} onChange={reload} />
              ))}
            </ul>
          ) : (
            <p className="empty">You’re all caught up. New uploads appear here after a sync.</p>
          )}
        </section>

        <section className="panel panel--pad side">
          <h2 className="panel-title">Coming up</h2>
          <ol className="upcoming">
            {data.comingUp.map((event) => {
              const date = new Date(`${event.date}T12:00:00Z`);
              return (
                <li key={`${event.date}-${event.title}`}>
                  <span className={`date-tile date-tile--${event.tone}`}>
                    <strong>{date.getUTCDate()}</strong>
                    <span>{date.toLocaleString("en-GB", { month: "short", timeZone: "UTC" }).toUpperCase()}</span>
                  </span>
                  <span className="upcoming__text">
                    <strong>{event.title}</strong>
                    {event.postId ? (
                      <Link to={`/posts/${event.postId}`} className="muted">
                        {event.detail}
                      </Link>
                    ) : (
                      <span className="muted">{event.detail}</span>
                    )}
                  </span>
                </li>
              );
            })}
          </ol>
          <Link className="panel__link" to="/posts?view=scheduled">
            Open content calendar
          </Link>
        </section>
      </div>

      <div className="row">
        <section className="panel grow" style={{ overflow: "hidden" }}>
          <div className="panel__head">
            <h2 className="panel-title">Latest shop orders</h2>
            <Link className="panel__link" to="/shop">
              All orders
            </Link>
          </div>
          {data.orders.length ? (
            <div className="table-wrap">
              <table className="ad-t" style={{ minWidth: 520 }}>
                <thead>
                  <tr>
                    <th scope="col" style={{ width: "18%" }}>
                      Order
                    </th>
                    <th scope="col" style={{ width: "36%" }}>
                      Items
                    </th>
                    <th scope="col" style={{ width: "20%" }}>
                      Total
                    </th>
                    <th scope="col" style={{ width: "26%" }}>
                      Status
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {data.orders.map((order) => (
                    <tr key={order.id}>
                      <td className="num">#{String(order.number).padStart(4, "0")}</td>
                      <td>{order.items.map((i) => `${i.name} × ${i.quantity}`).join(", ")}</td>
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
            <p className="empty">No orders yet. They’ll appear here once checkout is switched on.</p>
          )}
        </section>

        <section className="side enquiry-card">
          {data.enquiry ? (
            <>
              <h2 className="panel-title">New partnership enquiry</h2>
              <span className="enquiry-card__text">
                {data.enquiry.brand} · {data.enquiry.format}
                {data.enquiry.publishDate
                  ? ` · wants to publish in ${new Intl.DateTimeFormat("en-GB", { month: "long", timeZone: "UTC" }).format(new Date(data.enquiry.publishDate))}`
                  : ""}
              </span>
              <div className="actions">
                <Link className="btn btn--sm enquiry-card__review" to="/sponsorships">
                  Review
                </Link>
                {data.enquiry.email && (
                  <a
                    className="btn btn--sm enquiry-card__ghost"
                    href={`mailto:${data.enquiry.email}?subject=${encodeURIComponent("Maggie’s Home Cooking — media kit")}`}
                  >
                    Send media kit
                  </a>
                )}
              </div>
            </>
          ) : (
            <>
              <h2 className="panel-title">Partnerships</h2>
              <span className="enquiry-card__text">No new enquiries. New ones from the website land here.</span>
              <div className="actions">
                <Link className="btn btn--sm enquiry-card__review" to="/sponsorships">
                  Open pipeline
                </Link>
              </div>
            </>
          )}
        </section>
      </div>
    </>
  );
}
