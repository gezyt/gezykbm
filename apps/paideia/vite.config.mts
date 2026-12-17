import { reactRouter } from "@react-router/dev/vite";
import { defineConfig } from "vite";
import { envOnlyMacros } from "vite-env-only";
// import babel from "vite-plugin-babel";
import devtoolsJson from "vite-plugin-devtools-json";
import tsconfigPaths from "vite-tsconfig-paths";

// see https://react.dev/learn/react-compiler/installation#usage-with-react-router
// const ReactCompilerConfig = {
// 	/* ... */
// };

export default defineConfig(({ isSsrBuild }) => ({
	resolve: {
		alias: isSsrBuild
			? []
			: [
					{
						find: /^payload-db-mysql$/,
						replacement: new URL(
							"./app/utils/payload-db-mysql-shim.ts",
							import.meta.url,
						).pathname,
					},
				],
	},
	plugins: [
		reactRouter(),
		envOnlyMacros(),
		tsconfigPaths(),
		devtoolsJson(),
	],
	optimizeDeps: {
		exclude: ["file-type"],
		include: ["@excalidraw/excalidraw"],
	},
	server: {
		allowedHosts: [".localcan.dev"],
	},
	ssr: {
		external: ["@excalidraw/excalidraw", "bun"],
	},
	build: {
		rollupOptions: {
			external: ["bun"],
		},
	},
}));
