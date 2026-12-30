import { useEffect, useRef } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/**
 * Starts a newly opened page or search at the top; back and forward keep their
 * place, and so do filters on the same page.
 */
export const ScrollToTop = () => {
  const { pathname, search } = useLocation();
  const navigationType = useNavigationType();
  const page = `${pathname}?${new URLSearchParams(search).get("q") ?? ""}`;
  const lastPage = useRef(page);

  useEffect(() => {
    if (lastPage.current === page) return;
    lastPage.current = page;
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [page, navigationType]);

  return null;
};
