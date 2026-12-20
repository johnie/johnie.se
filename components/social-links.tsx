import { SOCIAL_LINKS } from "@/lib/site-links";

export const SocialLinks = () => (
  <div className="mt-6 -ml-3 flex items-center">
    {SOCIAL_LINKS.map((link) => (
      <a
        aria-label={link.name}
        className="rounded-icon text-muted-foreground hover:bg-surface active:bg-muted border-none p-3 transition duration-150 active:scale-[0.92] active:duration-0"
        href={link.href}
        key={link.name}
        rel="noopener noreferrer"
        target="_blank"
      >
        {link.icon}
      </a>
    ))}
  </div>
);
