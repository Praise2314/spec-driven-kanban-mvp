import { expect, test, type Page } from "@playwright/test";

const signIn = async (page: Page) => {
  await page.goto("/");
  await page.getByLabel("Username").fill("user");
  await page.getByLabel("Password").fill("password");
  await page.getByRole("button", { name: "Sign in" }).click();
};

test("requires sign-in before the board", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toHaveCount(0);
});

test("rejects invalid credentials", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Username").fill("wrong");
  await page.getByLabel("Password").fill("wrong");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Invalid username or password.", { exact: true })).toBeVisible();
});

test("logs out to the sign-in screen", async ({ page }) => {
  await signIn(page);
  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page.getByRole("heading", { name: "Sign in" })).toBeVisible();
});

test("loads the kanban board", async ({ page }) => {
  await signIn(page);
  await expect(page.getByRole("heading", { name: "Kanban Studio" })).toBeVisible();
  await expect(page.locator('[data-testid^="column-"]')).toHaveCount(5);
});

test("adds a card to a column", async ({ page }) => {
  await signIn(page);
  const cardTitle = `Playwright card ${Date.now()}`;
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByRole("button", { name: /add a card/i }).click();
  await firstColumn.getByPlaceholder("Card title").fill(cardTitle);
  await firstColumn.getByPlaceholder("Details").fill("Added via e2e.");
  await firstColumn.getByRole("button", { name: /add card/i }).click();
  await expect(firstColumn.getByText(cardTitle, { exact: true })).toBeVisible();
});

test("moves a card between columns", async ({ page }) => {
  await signIn(page);
  const card = page.getByTestId("card-card-1");
  const targetColumn = page.getByTestId("column-col-review");
  const cardBox = await card.boundingBox();
  const columnBox = await targetColumn.boundingBox();
  if (!cardBox || !columnBox) {
    throw new Error("Unable to resolve drag coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    columnBox.x + columnBox.width / 2,
    columnBox.y + 120,
    { steps: 12 }
  );
  await page.mouse.up();
  await expect(targetColumn.getByTestId("card-card-1")).toBeVisible();
});

test("persists card changes across reload", async ({ page }) => {
  await signIn(page);
  const cardTitle = `Persistent card ${Date.now()}`;
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByRole("button", { name: /add a card/i }).click();
  await firstColumn.getByPlaceholder("Card title").fill(cardTitle);
  await firstColumn.getByPlaceholder("Details").fill("Saved through the API.");
  await firstColumn.getByRole("button", { name: /add card/i }).click();
  await expect(firstColumn.getByText(cardTitle, { exact: true })).toBeVisible();

  await page.reload();
  await expect(page.getByText(cardTitle, { exact: true })).toBeVisible();
});

test("reports a failed card save and keeps the form available to retry", async ({ page }) => {
  await signIn(page);
  const cardTitle = `Retry card ${Date.now()}`;
  await page.route("**/api/board/cards", (route) =>
    route.fulfill({ status: 500, body: "test failure" })
  );
  const firstColumn = page.locator('[data-testid^="column-"]').first();
  await firstColumn.getByRole("button", { name: /add a card/i }).click();
  await firstColumn.getByPlaceholder("Card title").fill(cardTitle);
  await firstColumn.getByRole("button", { name: /add card/i }).click();

  await expect(page.locator("p[role='alert']")).toContainText(
    "The previous board state was restored."
  );
  await expect(firstColumn.getByPlaceholder("Card title")).toHaveValue(cardTitle);
  await expect(firstColumn.getByText(cardTitle, { exact: true })).toHaveCount(0);

  await page.unroute("**/api/board/cards");
  await firstColumn.getByRole("button", { name: /add card/i }).click();
  await expect(firstColumn.getByText(cardTitle, { exact: true })).toBeVisible();
});

test("moves a card into an empty column", async ({ page }) => {
  const board = {
    columns: [
      { id: "col-source", title: "Source", cardIds: ["card-empty-test"] },
      { id: "col-empty", title: "Empty", cardIds: [] as string[] },
    ],
    cards: {
      "card-empty-test": {
        id: "card-empty-test",
        title: "Move into empty",
        details: "Empty-column drop test",
      },
    },
  };

  await page.route("**/api/board**", async (route) => {
    if (route.request().method() === "GET") {
      await route.fulfill({ json: board });
      return;
    }

    const body = route.request().postDataJSON() as {
      columnId: string;
      position: number;
    };
    const movedColumn = board.columns.find((column) =>
      column.cardIds.includes("card-empty-test")
    );
    if (movedColumn) {
      movedColumn.cardIds = movedColumn.cardIds.filter(
        (id) => id !== "card-empty-test"
      );
    }
    const targetColumn = board.columns.find(
      (column) => column.id === body.columnId
    );
    targetColumn?.cardIds.splice(body.position, 0, "card-empty-test");
    await route.fulfill({ json: board });
  });

  await signIn(page);
  const card = page.getByTestId("card-card-empty-test");
  const targetColumn = page.getByTestId("column-col-empty");
  const target = targetColumn.getByText("Drop a card here");
  const cardBox = await card.boundingBox();
  const targetBox = await target.boundingBox();
  if (!cardBox || !targetBox) {
    throw new Error("Unable to resolve empty-column drop coordinates.");
  }

  await page.mouse.move(
    cardBox.x + cardBox.width / 2,
    cardBox.y + cardBox.height / 2
  );
  await page.mouse.down();
  await page.mouse.move(
    targetBox.x + targetBox.width / 2,
    targetBox.y + targetBox.height / 2,
    { steps: 12 }
  );
  await page.mouse.up();

  await expect(targetColumn.getByTestId("card-card-empty-test")).toBeVisible();
  await expect(
    page.getByTestId("column-col-source").getByTestId("card-card-empty-test")
  ).toHaveCount(0);
});
