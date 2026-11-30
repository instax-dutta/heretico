const SECTIONS = [
  { id: "plain-language", label: "In plain language" },
  { id: "ranked", label: "What gets ranked" },
  { id: "score", label: "The score" },
  { id: "best-pareto", label: "Best and Pareto" },
  { id: "verification", label: "Verification" },
  { id: "data-sources", label: "Data sources" },
  { id: "caveats", label: "Caveats" },
];

export function MethodologyNav() {
  return (
    <nav className="methodology-nav" aria-label="On this page">
      <ol>
        {SECTIONS.map((section) => (
          <li key={section.id}>
            <a href={`#${section.id}`}>{section.label}</a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
