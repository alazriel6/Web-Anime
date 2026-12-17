import test from "node:test";
import assert from "node:assert/strict";
import React from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { createServer } from "vite";

test("actual cards, navbar and sidebar render management controls only for a verified admin", async t => {
  const vite = await createServer({ server: { middlewareMode: true }, appType: "custom", logLevel: "error" });
  t.after(() => vite.close());
  const { AdminAuthContext } = await vite.ssrLoadModule("/src/context/adminSession.js");
  const { AnimeCollectionContext } = await vite.ssrLoadModule("/src/context/AnimeCollectionContext.js");
  const { AnimeListCard, AnimePosterCard } = await vite.ssrLoadModule("/src/components/AnimeCollectionCards.jsx");
  const { default: Navbar } = await vite.ssrLoadModule("/src/components/common/navbar.jsx");
  const { default: Sidebar } = await vite.ssrLoadModule("/src/components/common/CollectionSidebar.jsx");
  const anime = { id: 1, title: "Anime pengujian", rating: 9, genres: [], seasons: [] };
  const identities = [
    { loading: false, isAuthenticated: false, adminUser: null },
    { loading: false, isAuthenticated: true, adminUser: { role: "user" } },
    { loading: true, isAuthenticated: true, adminUser: { role: "admin" } },
    { loading: false, isAuthenticated: true, adminUser: { role: "admin" } },
  ];
  for (const session of identities) {
    const html = renderToStaticMarkup(React.createElement(AdminAuthContext.Provider, { value: session },
      React.createElement(AnimeCollectionContext.Provider, { value: { anime: [anime], loading: false } },
        React.createElement(MemoryRouter, null,
          React.createElement(Navbar),
          React.createElement(AnimeListCard, { anime }),
          React.createElement(AnimePosterCard, { anime }),
          React.createElement(Sidebar, { anime: [anime], params: new URLSearchParams() })))));
    const admin = !session.loading && session.isAuthenticated && session.adminUser?.role === "admin";
    assert.equal(html.includes('href="/anime-edit/1"'), admin, "edit links are absent from public markup");
    assert.equal(html.includes("Kelola anime"), admin, "navbar management is absent from public markup");
    assert.equal(html.includes("Rating admin"), false, "redundant admin label is absent");
    assert.equal(html.includes("Khusus admin"), admin, "admin-only hints are absent from public markup");
  }
});
