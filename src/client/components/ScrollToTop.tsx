import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";

/** Starts a newly opened page at the top; back and forward keep their place. */
export const ScrollToTop = () => {
  const { pathname } = useLocation();
  const navigationType = useNavigationType();

  useEffect(() => {
    if (navigationType !== "POP") window.scrollTo(0, 0);
  }, [pathname, navigationType]);

  return null;
};
