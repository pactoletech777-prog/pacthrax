import "./lib/branded-storage";
import { createRoot } from "react-dom/client";
import { HelmetProvider } from "react-helmet-async";
import App from "./App.tsx";
import "./index.css";
import { ErrorBoundary } from "./components/ErrorBoundary";
import { installGlobalErrorHandlers } from "./lib/error-log";

installGlobalErrorHandlers();

const root = document.getElementById("root");
if (!root) throw new Error("Point de montage introuvable");

createRoot(root).render(
  <HelmetProvider>
    <ErrorBoundary>
      <App />
    </ErrorBoundary>
  </HelmetProvider>,
);
