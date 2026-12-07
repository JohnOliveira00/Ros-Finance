import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { financePages } from "../../src/lib/navigation";

test("a raiz abre o dashboard demonstrativo sem acesso ao Supabase", async ({ page }, testInfo) => {
  const errors: string[] = [];
  const databaseRequests: string[] = [];
  page.on("pageerror", error => errors.push(error.message));
  page.on("request", request => { if (/\/rest\/v1|\/auth\/v1/.test(request.url())) databaseRequests.push(request.url()); });
  await page.goto("/");
  await expect(page).toHaveURL(/\/demo$/);
  await expect(page.getByText("Dados fictícios, somente leitura", { exact: false })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Olá, Amélie. Tudo no seu ritmo." })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Fluxo financeiro", exact: true })).toBeVisible();
  await page.screenshot({ path: testInfo.outputPath("dashboard-desktop.png"), fullPage: true });
  expect(databaseRequests).toEqual([]);
  expect(errors).toEqual([]);
});

test("alterna contextos sem recarregar o documento e navega por todos os módulos", async ({ page }) => {
  await page.goto("/demo");
  await page.evaluate(() => { document.body.dataset.navigationMarker = "preservado"; });
  await page.getByRole("button", { name: "Meu Salão", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Seu salão, em perspectiva." })).toBeVisible();
  await expect(page.getByRole("button", { name: "Meu Salão", exact: true })).toHaveAttribute("aria-pressed", "true");
  await page.getByLabel("Período financeiro").selectOption("quarter");
  for (const [path, label] of Object.entries(financePages).filter(([path]) => path !== "contas")) {
    await page.getByRole("navigation", { name: "Navegação principal" }).getByRole("link", { name: label, exact: true }).click();
    await expect(page.getByRole("heading", { level: 1, name: label, exact: true })).toBeVisible();
    await expect(page).toHaveURL(new RegExp(`/demo/${path}\\?context=salon&period=quarter`));
    await expect(page.getByRole("button", { name: "Meu Salão", exact: true })).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("link", { name: "Gerenciar contas financeiras" }).click();
  await expect(page.getByRole("heading", { level: 1, name: "Contas financeiras" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conta do salão", exact: true })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Conta principal", exact: true })).toHaveCount(0);
  expect(await page.evaluate(() => document.body.dataset.navigationMarker)).toBe("preservado");
});

test("filtra transações, exporta CSV e mostra estado vazio por período", async ({ page }) => {
  await page.goto("/demo/transacoes?context=personal&period=month");
  await page.getByLabel("Pesquisar", { exact: true }).fill("Compra a pagar");
  await page.getByLabel("Situação", { exact: true }).selectOption("pending");
  await page.getByLabel("Tipo", { exact: true }).selectOption("expense");
  await expect(page.getByRole("list", { name: "Lançamentos financeiros" }).getByRole("listitem")).toHaveCount(1);
  const downloaded = page.waitForEvent("download");
  await page.getByRole("button", { name: "Exportar CSV", exact: true }).click();
  const download = await downloaded;
  expect(download.suggestedFilename()).toContain("demo-personal");
  const csv = await readFile(await download.path(), "utf8");
  expect(csv).toContain('"Pessoal"');
  expect(csv).toContain("Compra a pagar");
  await page.getByLabel("De", { exact: true }).fill("2020-01-01");
  await page.getByLabel("Até", { exact: true }).fill("2020-01-31");
  await page.getByRole("button", { name: "Aplicar datas" }).click();
  await expect(page.getByRole("heading", { name: "Nenhum lançamento por aqui" })).toBeVisible();
});

test("o gráfico de categorias abre transações filtradas e metas têm histórico", async ({ page }) => {
  await page.goto("/demo?context=personal&period=month");
  await page.getByRole("link", { name: /Moradia/ }).click();
  await expect(page).toHaveURL(/category=/);
  await expect(page.getByLabel("Categoria", { exact: true })).not.toHaveValue("");
  await expect(page.getByRole("list", { name: "Lançamentos financeiros" })).toContainText("Aluguel da residência");
  await page.getByRole("navigation").getByRole("link", { name: "Metas e investimentos" }).click();
  await page.getByRole("button", { name: "Ver histórico de Reserva de emergência", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("dialog")).toContainText("Aporte");
  await page.getByRole("button", { name: "Fechar", exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

test("as rotas reais exigem configuração e rotas desconhecidas continuam sendo 404", async ({ request }) => {
  for (const path of Object.keys(financePages)) {
    const response = await request.get(`/${path}`);
    expect(response.status()).toBe(200);
    expect(response.url()).toContain("/configurar");
  }
  expect((await request.get("/demo/pagina-inexistente")).status()).toBe(404);
});

test.describe("navegação no smartphone", () => {
  test.use({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  test("mantém o toggle, menu e páginas sem rolagem horizontal", async ({ page }, testInfo) => {
    await page.goto("/demo");
    await expect(page.getByRole("button", { name: "Meu Salão", exact: true })).toBeVisible();
    await page.screenshot({ path: testInfo.outputPath("dashboard-mobile.png"), fullPage: true });
    for (const label of ["Transações", "Categorias", "Orçamentos", "Metas e investimentos", "Relatórios", "Configurações"]) {
      await page.getByRole("button", { name: "Abrir navegação" }).click();
      await page.getByRole("navigation").getByRole("link", { name: label, exact: true }).click();
      await expect(page.getByRole("heading", { level: 1, name: label, exact: true })).toBeVisible();
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth)).toBe(true);
    }
  });
});
