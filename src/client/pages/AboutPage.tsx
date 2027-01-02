import React, { useEffect } from "react";
import { Link, useLocation } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";
import { HAS_SCORES } from "../lib/demoMode";

const LINK = "font-semibold underline underline-offset-4 hover:text-sun";

const Section: React.FC<{ id: string; title: string; children: React.ReactNode }> = ({
  id,
  title,
  children,
}) => (
  <section id={id} className="scroll-mt-24">
    <h2 className="heading text-[clamp(26px,3vw,34px)]">{title}</h2>
    <div className="mt-3 space-y-3 text-[17px] text-lilac">{children}</div>
  </section>
);

export const AboutPage: React.FC = () => {
  const { hash, key } = useLocation();

  // The footer links straight to sections, also while this page is already open
  useEffect(() => {
    if (hash) document.getElementById(hash.slice(1))?.scrollIntoView();
  }, [hash, key]);

  return (
    <div className="mx-auto max-w-3xl space-y-10 px-5 py-10">
      <PageHeader
        title="What is Vibescade?"
        intro="Vibescade is a library of free, browser-based games coded with AI. Developers can submit their games to be featured."
      />

      <Section id="makers" title="Who makes the games">
        <p>
          Independent creators do. Each game belongs to the person who made it, and we credit them
          on its page with a link to their profile. You can see everyone on the{" "}
          <Link to="/creators" className={LINK}>
            creators page
          </Link>
          .
        </p>
        <p>Games run on their creators’ own sites, so pressing play takes you there.</p>
      </Section>

      <Section id="submitting" title="How submitting works">
        <p>
          Send us the link to your game, a short gameplay video, two screenshots and your
          social link. If you have a cover for the box, send that too. You don’t need an account. We look at every game before it goes on the shelf.
        </p>
        <Link to="/submit" className="btn btn-hot mt-2">
          Submit a game
        </Link>
      </Section>

      {HAS_SCORES && (
        <Section id="rankings" title="How rankings work">
          <p>
            <strong className="font-semibold text-white">Most played</strong> counts how often each
            game has been opened from here. Repeat clicks within ten minutes count once.
          </p>
          <p>
            <strong className="font-semibold text-white">Most upvoted</strong> counts the thumbs up
            from visitors.
          </p>
          <p>
            <strong className="font-semibold text-white">Hottest</strong> looks mostly at the last
            seven days, and newer games get a head start.
          </p>
          <Link to="/rankings" className="btn btn-dark mt-2">
            See the rankings
          </Link>
        </Section>
      )}

      <Section id="music" title="Music">
        <p>
          The cassette player plays{" "}
          <a
            href="https://opengameart.org/content/eyeless-retrowave"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            “Eyeless” by Never Sleep
          </a>
          , shared under{" "}
          <a
            href="https://creativecommons.org/licenses/by/4.0/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            CC BY 4.0
          </a>
          . We converted it to MP3. Its clicks and clunks are cut from{" "}
          <a
            href="https://freesound.org/people/cognito%20perceptu/sounds/98330/"
            target="_blank"
            rel="noopener noreferrer"
            className={LINK}
          >
            a recording by cognito perceptu
          </a>
          .
        </p>
      </Section>
    </div>
  );
};
