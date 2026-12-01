import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Hizzel: plan your new home before you move",
  description: "Plan your new home before you move. See what fits. Try Hizzel free for 7 days.",
};

export default function StartLayout({ children }: { children: React.ReactNode }) {
  return children;
}
