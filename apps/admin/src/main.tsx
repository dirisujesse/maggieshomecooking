import { lazy, StrictMode, Suspense } from "react";
import { createRoot } from "react-dom/client";
import { createBrowserRouter, RouterProvider } from "react-router";
import "./styles.css";
import { AppProvider } from "./app-context";
import { Layout } from "./components/Layout";
import { Overview } from "./pages/Overview";
import { Posts } from "./pages/Posts";
import { YouTubeQueue } from "./pages/YouTubeQueue";
import { Sponsorships } from "./pages/Sponsorships";
import { Shop } from "./pages/Shop";
import { Collections, MediaLibrary, Newsletter } from "./pages/Simple";
import { SettingsPage } from "./pages/Settings";

// The editor carries TipTap, so it loads only when a post is opened.
const Editor = lazy(() => import("./pages/Editor").then((m) => ({ default: m.Editor })));
const editor = (
  <Suspense fallback={<p className="loading">Loading…</p>}>
    <Editor />
  </Suspense>
);

const router = createBrowserRouter([
  {
    element: <Layout />,
    children: [
      { index: true, element: <Overview /> },
      { path: "posts", element: <Posts /> },
      { path: "posts/new", element: editor },
      { path: "posts/:id", element: editor },
      { path: "youtube", element: <YouTubeQueue /> },
      { path: "collections", element: <Collections /> },
      { path: "media", element: <MediaLibrary /> },
      { path: "sponsorships", element: <Sponsorships /> },
      { path: "supporters", element: <Sponsorships focus="support" /> },
      { path: "shop", element: <Shop /> },
      { path: "newsletter", element: <Newsletter /> },
      { path: "settings", element: <SettingsPage /> },
      { path: "*", element: <p className="empty">This page doesn’t exist.</p> },
    ],
  },
]);

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <AppProvider>
      <RouterProvider router={router} />
    </AppProvider>
  </StrictMode>,
);
