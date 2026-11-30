import { useId, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import PropTypes from "prop-types";
import { buildPages } from "./searchPages";
import { pageFields, postFields, queryWords, rank } from "./searchMatch";
import usePosts from "./usePosts";
import "./nav-search.css";

// Post titles can hold simple HTML. Show them as plain text.
const plain = (html) => new DOMParser().parseFromString(html || "", "text/html").body.textContent || "";

const POPULAR = ["/blog", "/submit-track", "/submit-spotlight", "/promotion", "/contact-us"];

export function SearchIcon({ size = 14 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <line x1="21" y1="21" x2="16.65" y2="16.65" />
    </svg>
  );
}

// panel = the full-width version used on phones and smaller screens.
export default function NavSearch({ routes, user, panel = false, onClose }) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(panel);
  const [active, setActive] = useState(0);
  const [used, setUsed] = useState(panel);
  const inputRef = useRef(null);
  const navigate = useNavigate();
  const listId = useId();
  const { posts, status } = usePosts(used);

  const pages = useMemo(() => buildPages(routes, user), [routes, user]);
  const cleanPosts = useMemo(
    () => posts.filter((p) => p.slug).map((p) => ({ ...p, title: plain(p.title) })),
    [posts],
  );

  const terms = queryWords(query);
  const pageResult = rank(pages, terms, pageFields, 5);
  const postResult = rank(cleanPosts, terms, postFields, 6);
  // When anything matches every word, leave out the merely similar results.
  const anyExact = [pageResult, postResult].some((r) => r.hits.length && !r.similar);
  const pageHits = anyExact && pageResult.similar ? [] : pageResult.hits;
  const postHits = anyExact && postResult.similar ? [] : postResult.hits;
  const nothing = terms.length > 0 && !pageHits.length && !postHits.length && status !== "loading";
  // With nothing typed, or nothing found, offer the main pages.
  const popular = !terms.length || nothing ? POPULAR.map((r) => pages.find((p) => p.route === r)).filter(Boolean) : [];

  const toPage = (p) => ({ key: p.route, to: p.route, title: p.title, note: p.description });
  const groups = [
    { label: pageResult.similar ? "Similar pages & options" : "Pages & options", items: pageHits.map(toPage) },
    {
      label: postResult.similar ? "Similar blog posts" : "Blog posts",
      items: postHits.map((p) => ({ key: p.id, to: `/blog/${p.slug}`, title: p.title, note: (p.category || "").replace(/-/g, " ") })),
    },
    { label: "Popular pages", items: popular.map(toPage) },
  ].filter((g) => g.items.length);
  const flat = groups.flatMap((g) => g.items);
  const current = Math.min(active, flat.length - 1);

  const finish = () => {
    setQuery("");
    setOpen(false);
    inputRef.current?.blur();
    onClose?.();
  };

  const choose = (item) => {
    finish();
    navigate(item.to);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape") { finish(); return; }
    if (!flat.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setOpen(true);
      const next = (current + (e.key === "ArrowDown" ? 1 : -1) + flat.length) % flat.length;
      setActive(next);
      document.getElementById(`${listId}-${next}`)?.scrollIntoView({ block: "nearest" });
    } else if (e.key === "Enter" && open && !e.nativeEvent.isComposing) {
      e.preventDefault();
      // Nothing found: don't jump to a popular page unless the arrows picked it.
      if (!nothing || active > 0) choose(flat[current]);
    }
  };

  let index = -1;
  return (
    <div
      className={`radr-search-wrap${panel ? " radr-search-wrap--panel" : ""}`}
      onBlur={(e) => { if (!panel && !e.currentTarget.contains(e.relatedTarget)) setOpen(false); }}
    >
      <div className="radr-search">
        <SearchIcon />
        <input
          ref={inputRef}
          type="text"
          inputMode="search"
          enterKeyHint="go"
          autoComplete="off"
          placeholder="Search posts, pages, settings…"
          aria-label="Search"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={open && flat.length ? `${listId}-${current}` : undefined}
          value={query}
          autoFocus={panel}
          onFocus={() => { setUsed(true); setOpen(true); }}
          onChange={(e) => { setQuery(e.target.value); setActive(0); setOpen(true); }}
          onKeyDown={onKeyDown}
        />
      </div>

      {open && (
        <div className="radr-search-results">
          <div aria-live="polite">
            {nothing && <p className="radr-search-note">No match for “{query.trim()}”. Try another word.</p>}
            {terms.length > 0 && status === "loading" && <p className="radr-search-note">Searching blog posts…</p>}
            {terms.length > 0 && status === "error" && <p className="radr-search-note">Blog posts couldn&apos;t load. Pages still work.</p>}
          </div>
          <div id={listId} role="listbox" aria-label="Search results">
            {groups.map((g) => (
              <div key={g.label} role="group" aria-label={g.label}>
                <div className="radr-search-label" aria-hidden="true">{g.label}</div>
                {g.items.map((item) => {
                  index += 1;
                  const i = index;
                  return (
                    <button
                      key={item.key}
                      id={`${listId}-${i}`}
                      type="button"
                      role="option"
                      tabIndex={-1}
                      aria-selected={i === current}
                      className="radr-search-item"
                      onMouseDown={(e) => e.preventDefault()}
                      onMouseEnter={() => setActive(i)}
                      onClick={() => choose(item)}
                    >
                      <span className="radr-search-title">{item.title}</span>
                      {item.note && <span className="radr-search-sub">{item.note}</span>}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

SearchIcon.propTypes = { size: PropTypes.number };

NavSearch.propTypes = {
  routes: PropTypes.arrayOf(PropTypes.object).isRequired,
  user: PropTypes.object,
  panel: PropTypes.bool,
  onClose: PropTypes.func,
};
