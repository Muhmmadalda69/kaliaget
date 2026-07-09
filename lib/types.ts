// Shared content types. The content tree is intentionally flexible: the CMS
// can edit any field, and the shape mirrors lib/default-content.json.

export interface Link {
  label: string;
  href: string;
}

export interface Stat {
  value: string;
  label: string;
}

export interface IconItem {
  icon: string;
  title: string;
  description: string;
  image?: string;
}

export interface SiteContent {
  site: {
    name: string;
    shortName: string;
    tagline: string;
    logoText: string;
  };
  nav: {
    links: Link[];
    cta: Link;
  };
  hero: {
    badge: string;
    title: string;
    subtitle: string;
    description: string;
    primaryCta: Link;
    secondaryCta: Link;
    stats: Stat[];
    image: string;
    imageAlt: string;
    image2: string;
    image2Alt: string;
    floatingCard: { title: string; subtitle: string };
  };
  about: {
    badge: string;
    heading: string;
    paragraphs: string[];
    image: string;
    points: { title: string; description: string }[];
  };
  features: {
    badge: string;
    heading: string;
    subheading: string;
    items: IconItem[];
  };
  community: {
    badge: string;
    heading: string;
    description: string;
    stats: Stat[];
    cta: Link;
    highlights: string[];
  };
  space: {
    badge: string;
    heading: string;
    description: string;
    activities: IconItem[];
  };
  gallery: {
    badge: string;
    heading: string;
    images: { src: string; alt: string }[];
  };
  testimonials: {
    badge: string;
    heading: string;
    items: { quote: string; name: string; role: string }[];
  };
  cta: {
    heading: string;
    description: string;
    button: Link;
  };
  contact: {
    badge: string;
    heading: string;
    description: string;
    address: string;
    email: string;
    phone: string;
    socials: { platform: string; url: string }[];
  };
  footer: {
    description: string;
    columns: { title: string; links: Link[] }[];
    copyright: string;
  };
}
