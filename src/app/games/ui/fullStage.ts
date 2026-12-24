import { useEffect } from "react";

/** While a run is open the stage covers the site, so lock scrolling and keep focus out of the page chrome. */
export function useFullStage(active: boolean) {
  useEffect(() => {
    if (!active) return;
    const chrome = [
      ...document.querySelectorAll<HTMLElement>("body > header, body > footer"),
    ].filter((node) => !node.inert);
    document.documentElement.classList.add("arcadeFull");
    for (const node of chrome) node.inert = true;
    return () => {
      document.documentElement.classList.remove("arcadeFull");
      for (const node of chrome) node.inert = false;
    };
  }, [active]);
}
