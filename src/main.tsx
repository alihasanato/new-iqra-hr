import { createRoot } from "react-dom/client";
import App from "./App.tsx";
import "./index.css";

// Disable default right-click context menu across the application
window.addEventListener("contextmenu", (e) => {
  e.preventDefault();
});

createRoot(document.getElementById("root")!).render(<App />);
