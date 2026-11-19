
import ModeratorShell from "@/components/ModeratorShell";

export default function ModeratorLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return <ModeratorShell>{children}</ModeratorShell>;
}
