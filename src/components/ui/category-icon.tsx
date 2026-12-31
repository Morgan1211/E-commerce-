import {
  Baby,
  CookingPot,
  Dumbbell,
  Gamepad2,
  Headphones,
  Laptop,
  Refrigerator,
  Shirt,
  ShoppingBasket,
  Smartphone,
  Sparkles,
  Tv,
  Package,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  Smartphone,
  Laptop,
  Headphones,
  Tv,
  Refrigerator,
  CookingPot,
  Shirt,
  Sparkles,
  ShoppingBasket,
  Gamepad2,
  Baby,
  Dumbbell,
  Package,
};

export function CategoryIcon({ name, className }: { name?: string | null; className?: string }) {
  const Icon = (name && ICONS[name]) || Package;
  return <Icon className={className} />;
}
