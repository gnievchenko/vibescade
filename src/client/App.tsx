import React from "react";
import { BrowserRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { AdminPage } from "./pages/AdminPage";
import { CreatorProfilePage } from "./pages/CreatorProfilePage";
import { CreatorsPage } from "./pages/CreatorsPage";
import { GameDetailPage } from "./pages/GameDetailPage";
import { HomePage } from "./pages/HomePage";
import { RankingsPage } from "./pages/RankingsPage";
import { SubmitPage } from "./pages/SubmitPage";

export const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/rankings" element={<RankingsPage />} />
          <Route path="/creators" element={<CreatorsPage />} />
          <Route path="/creators/:handle" element={<CreatorProfilePage />} />
          <Route path="/games/:slug" element={<GameDetailPage />} />
          <Route path="/submit" element={<SubmitPage />} />
          <Route path="/admin" element={<AdminPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </BrowserRouter>
  );
};
