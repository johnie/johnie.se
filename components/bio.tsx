import { AboutActions } from "@/components/about-actions";
import { useCurrentYear } from "@/lib/current-year";

const CAREER_START_YEAR = 2009;

const SHORT_BIO =
  "Johnie Hjelm is Head of Engineering at Omni. A self-taught developer living with spinal muscular atrophy, he writes and speaks about engineering leadership, inclusive teams, and AI as assistive technology.";

const BioQuote = ({ text }: { text: string }) => (
  <blockquote className="border-heading my-4 border-l-2 pl-6">
    <p className="text-muted-foreground leading-6.25 italic">{text}</p>
  </blockquote>
);

export const Bio = () => {
  const year = useCurrentYear();
  const longBio = `Johnie Hjelm is Head of Engineering at Omni, with over ${year - CAREER_START_YEAR} years in tech. A self-taught developer, he started as a high school intern at a Stockholm web agency and has since worked across design, fullstack development, and engineering leadership at companies including Mr Green, Bambuser, and SEB. Johnie lives with spinal muscular atrophy and relied on AI coding tools as assistive technology long before they went mainstream. He writes and speaks about engineering leadership, inclusive engineering cultures, and AI-assisted development. He also founded Crip in Tech, an initiative to get more disabled people into the tech industry.`;

  return (
    <>
      <h3 className="text-heading mt-10 mb-4 text-xl">Bio</h3>
      <p className="text-muted-foreground leading-6.25">
        This is made for journalists, podcast hosts, and event organizers to
        copy-and-paste.
      </p>
      <h4 className="text-heading mt-6">Short</h4>
      <BioQuote text={SHORT_BIO} />
      <h4 className="text-heading mt-6">Long</h4>
      <BioQuote text={longBio} />
      <AboutActions longBio={longBio} shortBio={SHORT_BIO} />
    </>
  );
};
