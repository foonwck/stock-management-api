import { Elysia } from "elysia";

import { inventoryRoutes } from "./routes/inventory";

const app = new Elysia()
  .get("/health", () => ({ status: "ok" }))
  .use(inventoryRoutes)
  .onError(({ code, error, set, path, request }) => {
    console.error("[API_ERROR]", {
      code,
      method: request.method,
      path,
      error,
    });

    if (code === "NOT_FOUND") {
      set.status = 404;
      return {
        message: "Route not found",
      };
    }

    if (code === "VALIDATION") {
      set.status = 400;
      return {
        message: "Validation error",
        detail: error.message,
      };
    }

    const errorName =
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      typeof (error as { name?: unknown }).name === "string"
        ? (error as { name: string }).name
        : "";

    if (errorName === "PrismaClientInitializationError") {
      set.status = 503;
      return {
        message: "Database connection error",
      };
    }

    set.status = 500;
    return {
      message: "Internal server error",
    };
  });

const port = Number(Bun.env.PORT ?? 3000);

app.listen(port);

console.log(`Inventory API is running on http://localhost:${port}`);
