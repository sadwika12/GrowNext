import { useCallback, useEffect, useState } from "react";
import { getErrorMessage } from "../api/client.js";

// Runs `fetcher` on mount and whenever `deps` change.
// `data` keeps its old value while a new request is loading, so lists do not flash empty.
// `setData` lets a page update the data optimistically; `reload` fetches again.
export function useFetch(fetcher, deps = []) {
  const [state, setState] = useState({ data: null, loading: true, error: "" });
  const [tick, setTick] = useState(0);

  useEffect(() => {
    let ignore = false; // drops the result of an outdated request
    setState((current) => ({ ...current, loading: true, error: "" }));
    fetcher()
      .then((data) => !ignore && setState({ data, loading: false, error: "" }))
      .catch((error) => !ignore && setState((current) => ({ ...current, loading: false, error: getErrorMessage(error) })));
    return () => {
      ignore = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [...deps, tick]);

  const reload = useCallback(() => setTick((value) => value + 1), []);
  const setData = useCallback(
    (update) => setState((current) => ({ ...current, data: typeof update === "function" ? update(current.data) : update })),
    [],
  );

  return { ...state, reload, setData };
}
