import React from "react";
import { useParams } from "react-router-dom";
import { NotFoundPanel } from "../components/NotFoundPanel";

/** Stands in for the outbound redirect, because the sample games do not exist. */
export const DemoPlayPage: React.FC = () => {
  const { slug } = useParams<{ slug: string }>();

  return (
    <NotFoundPanel
      title="Insert a real game here"
      message="This is a demo with sample games, so there is nothing to play yet. On the real site, this button opens the game in a new tab."
      backTo={`/games/${slug}`}
      backLabel="Back to the game"
    />
  );
};
