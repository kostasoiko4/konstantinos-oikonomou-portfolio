import { createRoot, hydrateRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

const container = document.getElementById("root")!;

// The production build ships the English page already rendered inside #root (scripts/prerender.mjs):
// attach to it instead of rendering again. It is empty in development and for the Greek version
// (cleared by the inline script in index.html), so the app renders from scratch there.
if (container.hasChildNodes()) hydrateRoot(container, <App />);
else createRoot(container).render(<App />);
