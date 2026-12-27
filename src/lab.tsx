import { createRoot } from "react-dom/client";
import { AStarMaze } from "./components/demos/AStarMaze";
import { BoidsCanvas } from "./components/demos/BoidsCanvas";
import { CollatzTerminal } from "./components/demos/CollatzTerminal";

const demos: Record<string, () => React.JSX.Element> = {
  flock: BoidsCanvas,
  maze: AStarMaze,
  collatz: CollatzTerminal,
};

export function mountDemo(el: HTMLElement, id: string) {
  const Demo = demos[id];
  if (Demo) createRoot(el).render(<Demo />);
}
