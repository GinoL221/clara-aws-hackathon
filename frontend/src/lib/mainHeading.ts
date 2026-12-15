export function followMainHeading(event: MouseEvent) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  const heading = document.getElementById("main-heading");
  if (!heading) return;

  event.preventDefault();
  heading.focus();
  heading.scrollIntoView({ block: "start" });
}

export function scrollToTopAndFocusHeading(event: MouseEvent) {
  if (event.button !== 0 || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;

  event.preventDefault();
  document.getElementById("main-heading")?.focus({ preventScroll: true });
  window.scrollTo({ top: 0, behavior: "auto" });
}
