import { CaretRight, MagnifyingGlass, Ranking, TreeStructure } from "@phosphor-icons/react/ssr";

const PATHS = [
  {
    href: "/models/",
    label: "I know my model",
    description: "Search the original model name.",
    icon: MagnifyingGlass,
  },
  {
    href: "/leaderboard/",
    label: "Show me the cleanest conversions",
    description: "Compare the strongest published evidence.",
    icon: Ranking,
  },
  {
    href: "/families/",
    label: "Browse by model family",
    description: "Start with a model line such as Qwen or Llama.",
    icon: TreeStructure,
  },
];

export function QuickPaths() {
  return (
    <nav className="quick-paths" aria-label="Discovery paths">
      {PATHS.map((path) => {
        const Icon = path.icon;
        return (
          <a className="quick-path" href={path.href} key={path.href}>
            <Icon size={22} weight="bold" aria-hidden="true" />
            <span className="quick-path__copy">
              <strong>{path.label}</strong>
              <span>{path.description}</span>
            </span>
            <CaretRight className="quick-path__arrow" size={17} weight="bold" aria-hidden="true" />
          </a>
        );
      })}
    </nav>
  );
}
