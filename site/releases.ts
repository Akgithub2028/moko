export {};

const close = document.querySelector<HTMLAnchorElement>(".releases-close");

close?.addEventListener("click", (event) => {
  if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const landing = new URL(close.href);
  const navigation = (window as Window & {
    navigation?: {
      currentEntry: { index: number } | null;
      entries(): NavigationHistoryEntry[];
    };
  }).navigation;
  const index = navigation?.currentEntry?.index ?? -1;
  const previous = navigation
    ? navigation.entries()[index - 1]?.url
    : history.length > 1 && document.referrer;
  if (!previous) return;

  const page = new URL(previous);
  if (page.origin !== landing.origin) return;
  if (page.pathname !== landing.pathname && page.pathname !== `${landing.pathname}index.html`) return;

  event.preventDefault();
  history.back();
});
