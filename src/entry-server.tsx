import { renderToString } from "react-dom/server";
import App from "./App";

/**
 * Renders the English page to HTML at build time. scripts/prerender.mjs puts it inside #root in dist/index.html,
 * so search engines and AI crawlers that don't run JavaScript still read the name, the work and the experience.
 */
export const render = () => renderToString(<App />);
