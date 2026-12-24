import "./styles.css";
import { App } from "./ui/app";

const root = document.querySelector("#app");
if (!(root instanceof HTMLElement)) {
  throw new Error("Missing #app root");
}

const app = new App(root);
void app.start().catch((error: unknown) => {
  console.error(error);
  root.textContent = "Akshara Quest failed to start. Check the console for details.";
});
