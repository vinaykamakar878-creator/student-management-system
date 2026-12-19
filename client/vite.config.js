import path from "node:path";
import { fileURLToPath } from "node:url";
import { defineConfig, normalizePath } from "vite";
import { scanProject } from "./code-index.mjs";

const clientDirectory = path.dirname(fileURLToPath(import.meta.url));
const projectDirectory = path.dirname(clientDirectory);
const serverDirectory = path.join(projectDirectory, "server");
const clientSource = normalizePath(path.join(clientDirectory, "src"));
const serverSource = normalizePath(serverDirectory);
const virtualModule = "virtual:concept-index";
const resolvedModule = `\0${virtualModule}`;

export default defineConfig({
  plugins: [{
    name: "student-concept-index",
    resolveId(id) {
      return id === virtualModule ? resolvedModule : null;
    },
    async load(id) {
      if (id === resolvedModule) {
        return `export default ${JSON.stringify(await scanProject(projectDirectory))};`;
      }
    },
    configureServer(server) {
      server.watcher.add(serverDirectory);
      server.watcher.on("all", (event, file) => {
        if (!["add", "change", "unlink"].includes(event) || !/\.(js|jsx|ts|tsx)$/.test(file)) return;
        const changed = normalizePath(path.resolve(file));
        if (!changed.startsWith(serverSource + "/") && !changed.startsWith(clientSource + "/")) return;
        if (changed.startsWith(clientSource + "/learning/") || changed.includes("/node_modules/")) return;
        const module = server.moduleGraph.getModuleById(resolvedModule);
        if (module) {
          server.moduleGraph.invalidateModule(module);
          server.ws.send({ type: "full-reload" });
        }
      });
    },
  }],
});
