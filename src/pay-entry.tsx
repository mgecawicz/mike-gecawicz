import { createRoot } from "react-dom/client";
import "./styles/pay.css";
import Pay from "./components/Pay";

export function mount() {
  document.body.innerHTML = '<div id="root"></div>';
  createRoot(document.getElementById("root")!).render(<Pay />);
  document.documentElement.classList.remove("is-pay");
}
