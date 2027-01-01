import React from "react";
import { BrowserRouter, HashRouter, Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout";
import { NotFoundPanel } from "./components/NotFoundPanel";
import { ScrollToTop } from "./components/ScrollToTop";
import { ACCOUNTS_URL } from "./lib/account";
import { HAS_SCORES, IS_DEMO, TAKES_SUBMISSIONS } from "./lib/demoMode";
import { AboutPage } from "./pages/AboutPage";
import { AccountPage } from "./pages/AccountPage";
import { AdminPage } from "./pages/AdminPage";
import { CreatorProfilePage } from "./pages/CreatorProfilePage";
import { CreatorsPage } from "./pages/CreatorsPage";
import { GameDetailPage } from "./pages/GameDetailPage";
import { HomePage } from "./pages/HomePage";
import { PrivacyPage } from "./pages/PrivacyPage";
import { RankingsPage } from "./pages/RankingsPage";
import { ReviewPage } from "./pages/ReviewPage";
import { SendGamePage } from "./pages/SendGamePage";
import { SubmitPage } from "./pages/SubmitPage";

// Static hosts cannot rewrite deep links, so the static build keeps its routes in the hash.
const Router = IS_DEMO ? HashRouter : BrowserRouter;

export const App: React.FC = () => {
  return (
    <Router>
      <ScrollToTop />
      <Layout>
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/about" element={<AboutPage />} />
          {ACCOUNTS_URL && (
            <>
              <Route path="/account" element={<AccountPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
            </>
          )}
          <Route path="/creators" element={<CreatorsPage />} />
          <Route path="/creators/:handle" element={<CreatorProfilePage />} />
          <Route path="/games/:slug" element={<GameDetailPage />} />
          {HAS_SCORES && <Route path="/rankings" element={<RankingsPage />} />}
          {IS_DEMO && TAKES_SUBMISSIONS ? (
            <>
              <Route path="/submit" element={<SendGamePage />} />
              <Route path="/review" element={<ReviewPage />} />
            </>
          ) : IS_DEMO ? (
            <Route
              path="/submit"
              element={
                <NotFoundPanel
                  title="Submissions open soon"
                  message="We are starting with a hand-picked shelf of games. Soon you will be able to send in your own."
                  backTo="/"
                  backLabel="Back to the arcade"
                />
              }
            />
          ) : (
            <>
              <Route path="/submit" element={<SubmitPage />} />
              <Route path="/admin" element={<AdminPage />} />
            </>
          )}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Layout>
    </Router>
  );
};
