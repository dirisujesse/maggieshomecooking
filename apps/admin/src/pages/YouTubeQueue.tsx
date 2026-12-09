import { relativeTime } from "@maggies/core";
import type { QueueItem } from "../api";
import { useLoad } from "../app-context";
import { Icon } from "../components/Icon";
import { QueueRow, useYouTubeSync } from "./Overview";

interface Queue {
  items: QueueItem[];
  total: number;
  lastSyncedAt: string | null;
  connected: boolean;
}

export function YouTubeQueue() {
  const { data, error, reload } = useLoad<Queue>("/youtube/queue");
  const { sync, syncing } = useYouTubeSync(reload);

  return (
    <>
      <div className="page-head">
        <div className="page-head__titles">
          <h1 className="page-title">YouTube sync</h1>
          <span className="page-sub">
            New uploads come in as drafts. Finish each with its story and recipe, or add a Short to the post it belongs to.
            {data?.lastSyncedAt ? ` Last synced ${relativeTime(data.lastSyncedAt)}.` : ""}
          </span>
        </div>
        <div className="actions">
          <button type="button" className="btn btn--primary" onClick={sync} disabled={syncing}>
            <Icon name="sync" />
            {syncing ? "Syncing…" : "Sync now"}
          </button>
        </div>
      </div>

      {data && !data.connected && (
        <p className="notice">
          YouTube isn’t connected yet. Add the <code>YOUTUBE_API_KEY</code> and <code>YOUTUBE_CHANNEL_ID</code> secrets to the dashboard’s
          Cloudflare project, then sync.
        </p>
      )}

      <section className="panel" style={{ overflow: "hidden" }}>
        <div className="panel__head panel__head--rule">
          <h2 className="panel-title">Waiting for a post{data ? ` · ${data.total}` : ""}</h2>
        </div>
        {error ? (
          <p className="empty error-text">{error}</p>
        ) : !data ? (
          <p className="loading">Loading…</p>
        ) : data.items.length ? (
          <ul className="queue">
            {data.items.map((item) => (
              <QueueRow key={item.video.youtubeId} item={item} onChange={reload} />
            ))}
          </ul>
        ) : (
          <p className="empty">You’re all caught up. Every video and Short is in a post.</p>
        )}
      </section>
    </>
  );
}
