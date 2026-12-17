import { Routes, Route, Navigate } from "react-router-dom";
import "./App.css";
import Navbar from "./components/common/navbar.jsx";
import Content from "./components/main/content.jsx";
import Footer from "./components/common/footer.jsx";
import Genre from "./components/main/genre.jsx";
import TahunRilis from "./components/main/tahun-rilis.jsx";
import AnimeList from "./components/main/animelist.jsx";
import About from "./components/main/about.jsx";
import AnimeDetail from "./components/main/AnimeDetail.jsx";
import AnimeBrowse from "./components/main/AnimeBrowse.jsx";
import AnimeSchedule from "./components/main/AnimeSchedule.jsx";
import ExploreAnimeDetail from "./components/main/ExploreAnimeDetail.jsx";
import ExploreLayout from "./components/main/ExploreLayout.jsx";
import ExploreRedirect from "./components/common/ExploreRedirect.jsx";
import AnimeInsertForm from "./components/AnimeInsertForm.jsx";
import JacobAdmin from "./components/JacobAdmin.jsx";
import AdminRoute from "./components/AdminRoute.jsx";
import { AdminAuthProvider } from "./context/AdminAuthContext.jsx";
import AnimeCollectionProvider from "./context/AnimeCollectionProvider.jsx";
import RouteViewport from "./components/common/RouteViewport.jsx";

function App() {
  return (
    <AdminAuthProvider>
      <AnimeCollectionProvider>
      <div className="app-layout">
      <Navbar />
      <RouteViewport>
      <Routes>
        <Route path="/" element={<Content />} />
        <Route path="/anime-list" element={<AnimeList />} />
        <Route path="/genre" element={<Genre />} />
        <Route path="/tahun-rilis" element={<TahunRilis />} />
        <Route path="/about" element={<About />} />
        <Route path="/jelajahi" element={<ExploreLayout />}>
          <Route index element={<Navigate to="ongoing" replace />} />
          <Route path="ongoing" element={<AnimeBrowse key="ongoing" category="ongoing" />} />
          <Route path="segera-tayang" element={<AnimeBrowse key="upcoming" category="upcoming" />} />
          <Route path="jadwal" element={<AnimeSchedule />} />
        </Route>
        <Route path="/jadwal-tayang" element={<ExploreRedirect to="/jelajahi/jadwal" />} />
        <Route path="/ongoing" element={<ExploreRedirect to="/jelajahi/ongoing" />} />
        <Route path="/segera-tayang" element={<ExploreRedirect to="/jelajahi/segera-tayang" />} />
        <Route path="/jelajahi/anime/:provider/:id" element={<ExploreAnimeDetail />} />
        <Route path="/search" element={<Content />} />
        {/* Link Rahasia Masuk Admin Jacob */}
        <Route path="/jacob" element={<JacobAdmin />} />
        {/* Route Input Anime yang Diproteksi Khusus Admin */}
        <Route
          path="/anime-edit/:id"
          element={<AdminRoute><AnimeInsertForm /></AdminRoute>}
        />
        <Route
          path="/anime-insert"
          element={
            <AdminRoute>
              <AnimeInsertForm />
            </AdminRoute>
          }
        />
        {/* Detail anime */}
        <Route path="/anime/:id" element={<AnimeDetail />} />
      </Routes>
      </RouteViewport>
      <Footer />
      </div>
      </AnimeCollectionProvider>
    </AdminAuthProvider>
  );
}

export default App;
