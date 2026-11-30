import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react/ssr";

export function SearchForm({
  id = "global-model-search",
  submitLabel = "Search",
}: {
  id?: string;
  submitLabel?: string;
}) {
  return (
    <form className="search-form" action="/models/" method="get" role="search">
      <label className="sr-only" htmlFor={id}>
        Search canonical base models
      </label>
      <div className="search-field">
        <MagnifyingGlass
          className="search-field__icon"
          size={16}
          weight="bold"
          aria-hidden="true"
        />
        <input
          className="search-field__input"
          id={id}
          type="search"
          name="q"
          placeholder="Search the original model, e.g. Qwen3-4B…"
          autoComplete="off"
        />
        <button className="search-field__submit" type="submit">
          {submitLabel}
          <ArrowRight size={15} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
