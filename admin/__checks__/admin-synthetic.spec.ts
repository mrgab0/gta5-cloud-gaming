import { test, expect } from "@playwright/test";

test.describe("Cloud Gaming Admin Synthetic Check", () => {
  test("Dashboard page loads with navigation links", async ({ page }) => {
    await page.goto("/");
    // Expect title or main header
    await expect(page.locator("h1")).toContainText("CLOUD GAMING");
    await expect(page.getByText("Panel de Control General")).toBeVisible();
    
    // Check navigation links
    await expect(page.getByRole("link", { name: "Dashboard" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Flota de Servidores" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Sesiones en Vivo" })).toBeVisible();
    await expect(page.getByRole("link", { name: "Usuarios y Billeteras" })).toBeVisible();
  });

  test("API Stats endpoint responds successfully", async ({ request }) => {
    const response = await request.get("/api/admin/stats");
    expect(response.status()).toBe(200);
    const body = await response.json();
    expect(body).toHaveProperty("success");
    if (body.success) {
      expect(body.data).toHaveProperty("totalUsers");
      expect(body.data).toHaveProperty("activeSessions");
      expect(body.data).toHaveProperty("idleServers");
    }
  });

  test("Servers page renders fleet management table", async ({ page }) => {
    await page.goto("/servers");
    await expect(page.getByText("Flota de Servidores (TensorDock)")).toBeVisible();
    await expect(page.locator("table")).toBeVisible();
  });

  test("Sessions page renders live monitor table", async ({ page }) => {
    await page.goto("/sessions");
    await expect(page.getByText("Sesiones de Juego en Vivo")).toBeVisible();
  });

  test("Users page renders wallet management table", async ({ page }) => {
    await page.goto("/users");
    await expect(page.getByText("Usuarios y Billeteras")).toBeVisible();
  });
});
