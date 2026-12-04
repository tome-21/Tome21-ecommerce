import { useEffect } from "react";
import { useLocation } from "react-router-dom";
import { track } from "../utils/track";

export default function usePageViews() {
  const { pathname } = useLocation();

  useEffect(() => {
    if (!pathname.startsWith("/admin")) track("page_view");
  }, [pathname]);
}