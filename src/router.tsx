import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";

export const getRouter = () => {
  const queryClient = new QueryClient();

  const router = createRouter({
    routeTree,
    context: { queryClient },
    scrollRestoration: true,
    // Prerendering requests "/freeestimate/"; preserve avoids a redirect so the static page can build.
    trailingSlash: "preserve",
    defaultPreloadStaleTime: 0,
  });

  return router;
};
