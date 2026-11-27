import { defineConfig } from "checkly";

/**
 * Checkly Cloud Synthetic Monitoring configuration.
 * Executes Playwright checks in the cloud against the production/preview Vercel URL.
 */
export default defineConfig({
  projectName: "Cloud Gaming Admin Control Plane",
  logicalId: "cloud-gaming-admin",
  repoUrl: "https://github.com/mrgab0/gta5-cloud-gaming",
  checks: {
    locations: ["us-east-1", "sa-east-1"],
    frequency: 10,
    checkMatch: "**/__checks__/**/*.spec.ts",
    playwrightConfig: {
      use: {
        baseURL: process.env.ENVIRONMENT_URL || "https://cloud-gaming-admin.vercel.app",
        viewport: { width: 1280, height: 720 },
      },
    },
  },
  cli: {
    runLocation: "us-east-1",
  },
});
