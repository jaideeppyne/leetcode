import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { nativeRunnerPlugin } from "./server/nativeRunner";

export default defineConfig({
  plugins: [react(), nativeRunnerPlugin()],
});
