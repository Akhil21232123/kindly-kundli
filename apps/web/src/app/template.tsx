import { ViewTransition } from "react";

/** Re-mounts on every navigation, so each page enters/exits through the depth transition in styles/depth.css. */
export default function Template({ children }: { children: React.ReactNode }) {
  return <ViewTransition enter="page-in" exit="page-out" default="none">{children}</ViewTransition>;
}
