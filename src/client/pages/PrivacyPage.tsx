import React from "react";
import { Link } from "react-router-dom";
import { PageHeader } from "../components/PageHeader";

const LINK = "font-semibold text-white underline underline-offset-4 hover:text-sun";

const Section: React.FC<{ title: string; children: React.ReactNode }> = ({ title, children }) => (
  <section>
    <h2 className="heading text-[clamp(26px,3vw,34px)]">{title}</h2>
    <div className="mt-3 space-y-3 text-[17px] text-lilac">{children}</div>
  </section>
);

/** Keep this true: it describes what src/accounts, src/scores and src/submissions store. */
export const PrivacyPage: React.FC = () => (
  <div className="mx-auto max-w-3xl space-y-10 px-5 py-10">
    <PageHeader
      title="Privacy"
      intro="We keep as little about you as we can. No ads, no tracking, and we never sell anything."
    />

    <Section title="Without an account">
      <p>
        Your recently played games and favourites stay in your browser. Plays and upvotes are
        counted with a random number your browser makes up, so we don’t know whose they are.
      </p>
      <p>
        To stop abuse, our servers turn your IP address into a scrambled code that is deleted within
        days.
      </p>
    </Section>

    <Section title="With an account">
      <p>
        When you sign in, Google tells us one thing: an ID number for your account. We store a
        scrambled version of it. We don’t ask for your name, email address or picture.
      </p>
      <p>
        We also store your favourites, your nickname and your comments. Everyone can see your
        nickname and comments. One cookie keeps you signed in for up to 180 days.
      </p>
      <p>You need to be at least 13 to make an account.</p>
    </Section>

    <Section title="Deleting it">
      <p>
        You can delete a comment under the comment itself, and everything at once on{" "}
        <Link to="/account" className={LINK}>
          your account page
        </Link>
        . It is gone right away. If you were blocked from commenting, we keep only the scrambled ID,
        so the block still works.
      </p>
    </Section>

    <Section title="If you submit a game">
      <p>
        We store what you put in the form: the links, the video and the pictures. If we publish the
        game, those show on the site, except the two screenshots.
      </p>
    </Section>

    <Section title="Who else is involved">
      <p>
        The site is hosted by GitHub, our data is stored by Cloudflare, sign-in runs through Google,
        and the lettering comes from Google Fonts. They see your IP address when your browser
        connects to them. Games run on their creators’ own sites, which have their own rules.
      </p>
    </Section>

    <Section title="Questions">
      <p>
        Ask us{" "}
        <a
          href="https://github.com/gnievchenko/vibescade/issues"
          target="_blank"
          rel="noopener noreferrer"
          className={LINK}
        >
          on GitHub
        </a>
        . Messages there are public, so leave out anything private.
      </p>
    </Section>
  </div>
);
