import { QueryClient } from "@tanstack/react-query";
import { createRouter } from "@tanstack/react-router";
import { routeTree } from "./routeTree.gen";
import { DEFAULT_LANG, localizePath, splitLangPath, type Lang } from "@/lib/locale";
import { TRANSLATION_QUERY_ROOT } from "@/lib/translation-query";

/** Language of the location the router is on (set when a URL is parsed). */
export type LangState = { lang: Lang };

type TranslationData = { translations: string[]; missing: boolean };
type DehydratedQueries = { translations: Array<{ key: string[]; data: TranslationData }> };

export const getRouter = () => {
  const queryClient = new QueryClient();
  const langState: LangState = { lang: DEFAULT_LANG };

  const router = createRouter({
    routeTree,
    context: { queryClient, langState },
    scrollRestoration: true,
    defaultPreloadStaleTime: 0,
    defaultViewTransition: true,
    // /en/archivio is routed as /archivio; links are written back with the
    // prefix of the current language.
    rewrite: {
      input: ({ url }) => {
        const { lang, pathname } = splitLangPath(url.pathname);
        langState.lang = lang;
        url.pathname = pathname;
        return url;
      },
      output: ({ url }) => {
        url.pathname = localizePath(url.pathname, langState.lang);
        return url;
      },
    },
    // Translations read on the server travel with the page, so the browser
    // hydrates the same translated text the server rendered.
    dehydrate: (): DehydratedQueries => ({
      translations: queryClient
        .getQueriesData({ queryKey: [TRANSLATION_QUERY_ROOT] })
        .filter(([, data]) => data !== undefined)
        .map(([key, data]) => ({ key: key as string[], data: data as TranslationData })),
    }),
    hydrate: (dehydrated: DehydratedQueries) => {
      for (const { key, data } of dehydrated?.translations ?? []) {
        queryClient.setQueryData(key, data);
      }
    },
  });

  return router;
};
