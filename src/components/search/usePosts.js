import { useEffect, useState } from "react";
import { supabase } from "../../supabaseClient"; // relative: no Vite alias covers top-level src/ files

const MAX_AGE_MS = 5 * 60 * 1000;
let cache = null; // { posts, at }, shared by every page's navbar

// Published posts, loaded the first time someone uses the search.
export default function usePosts(wanted) {
  const [state, setState] = useState(() => ({ posts: cache?.posts || [], status: cache ? "ready" : "idle" }));

  useEffect(() => {
    if (!wanted) return undefined;
    if (cache && Date.now() - cache.at < MAX_AGE_MS) {
      setState({ posts: cache.posts, status: "ready" });
      return undefined;
    }
    let live = true;
    setState((s) => ({ ...s, status: "loading" }));
    supabase
      .from("posts")
      .select("id, title, slug, category, excerpt, author_name, published_at")
      .eq("status", "published") // staff can read drafts, so filter here too
      .order("published_at", { ascending: false })
      .limit(500)
      .then(({ data, error }) => {
        if (error) throw error;
        cache = { posts: data || [], at: Date.now() };
        if (live) setState({ posts: cache.posts, status: "ready" });
      })
      .catch((err) => {
        console.error("search: couldn't load posts", err);
        if (live) setState((s) => ({ ...s, status: "error" }));
      });
    return () => { live = false; };
  }, [wanted]);

  return state;
}
