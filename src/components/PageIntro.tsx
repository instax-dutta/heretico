import type { ReactNode } from "react";

export function PageIntro({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children?: ReactNode;
}) {
  return (
    <header className="page-header page-intro">
      <h1>{title}</h1>
      <p>{description}</p>
      {children ? <div className="page-intro__details">{children}</div> : null}
    </header>
  );
}
