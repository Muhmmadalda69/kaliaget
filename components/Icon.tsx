import {
  Sprout,
  Droplets,
  Sun,
  Leaf,
  Recycle,
  Bug,
  Music,
  Palette,
  BookOpen,
  Users,
  Sparkles,
  Heart,
  type LucideIcon,
} from "lucide-react";

// Maps content-editable icon name strings to Lucide SVG components.
const MAP: Record<string, LucideIcon> = {
  sprout: Sprout,
  droplets: Droplets,
  sun: Sun,
  leaf: Leaf,
  recycle: Recycle,
  bug: Bug,
  music: Music,
  palette: Palette,
  "book-open": BookOpen,
  users: Users,
  sparkles: Sparkles,
  heart: Heart,
};

export function Icon({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  const Cmp = MAP[name] ?? Leaf;
  return <Cmp className={className} aria-hidden="true" />;
}

export const AVAILABLE_ICONS = Object.keys(MAP);
