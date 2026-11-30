import { ArrowRight, MagnifyingGlass } from "@phosphor-icons/react/ssr";

export function SearchForm() {
  return (
    <form className="search-form" action="/models/" method="get" role="search">
      <label className="sr-only" htmlFor="global-model-search">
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
          id="global-model-search"
          type="search"
          name="q"
          placeholder="Search an original model, e.g. Qwen3-4B"
          autoComplete="off"
        />
        <button className="search-field__submit" type="submit">
          Search
          <ArrowRight size={15} weight="bold" aria-hidden="true" />
        </button>
      </div>
    </form>
  );
}
