import { ViewTransition, type ReactNode } from "react";

/** Used from template.tsx files, which remount on navigation and so give each page an enter and an exit. */
export const PageMotion = ({ children }: { children: ReactNode }) => (
  <ViewTransition enter={{ deeper: "page-deeper", back: "page-back", default: "page-in" }} exit="page-out" default="none"><div>{children}</div></ViewTransition>
);
