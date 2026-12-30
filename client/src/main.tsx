import React from "react";
import ReactDOM from "react-dom/client";
import "@fontsource-variable/figtree";
import App from "./App";
import CrashGuard from "./components/CrashGuard";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")!).render(
  <React.StrictMode>
    <CrashGuard whole>
      <App />
    </CrashGuard>
  </React.StrictMode>
);
