import { Elysia, t } from "elysia";
import { prisma } from "../lib/prisma";

export const inventoryRoutes = new Elysia({ prefix: "/inventory" })
  .get(
    "/",
    async ({ query }) => {
      const lowStockEnabled = query.low_stock === "true";
      const products = await prisma.product.findMany({
        where: lowStockEnabled ? { quantity: { lte: 10 } } : undefined,
        orderBy: { name: "asc" },
      });

      return {
        count: products.length,
        data: products,
      };
    },
    {
      query: t.Object({
        low_stock: t.Optional(
          t.Union([t.Literal("true"), t.Literal("false")])
        ),
      }),
      detail: {
        summary: "Get inventory products",
      },
    }
  )
  .get(
    "/:id",
    async ({ params, set }) => {
      const product = await prisma.product.findUnique({
        where: { id: params.id },
      });

      if (!product) {
        set.status = 404;
        return { message: "Product not found" };
      }

      return product;
    },
    {
      params: t.Object({
        id: t.String({ format: "uuid" }),
      }),
    }
  )
  .post(
    "/",
    async ({ body, set }) => {
      try {
        const product = await prisma.product.create({
          data: {
            name: body.name.trim(),
            sku: body.sku.trim(),
            zone: body.zone.trim(),
            quantity: body.quantity ?? 0,
          },
        });

        set.status = 201;
        return {
          message: "Product created",
          data: product,
        };
      } catch (error: unknown) {
        const prismaCode =
          typeof error === "object" &&
          error !== null &&
          "code" in error &&
          typeof (error as { code?: unknown }).code === "string"
            ? (error as { code: string }).code
            : undefined;

        if (prismaCode === "P2002") {
          set.status = 409;
          return {
            message: "SKU already exists",
          };
        }

        throw error;
      }
    },
    {
      body: t.Object({
        name: t.String({ minLength: 1 }),
        sku: t.String({ minLength: 1 }),
        zone: t.String({ minLength: 1 }),
        quantity: t.Optional(t.Numeric({ default: 0, minimum: 0 })),
      }),
      detail: {
        summary: "Create inventory product",
      },
    }
  )
  .patch(
    "/:id/adjust",
    async ({ params, body, set }) => {
      const product = await prisma.product.findUnique({
        where: { id: params.id },
      });

      if (!product) {
        set.status = 404;
        return {
          message: "Product not found",
        };
      }

      const nextQuantity = product.quantity + body.change;
      if (nextQuantity < 0) {
        set.status = 400;
        return {
          message: "Stock cannot be negative",
        };
      }

      const updated = await prisma.product.update({
        where: { id: params.id },
        data: { quantity: nextQuantity },
      });

      return {
        message: "Stock adjusted",
        data: updated,
      };
    },
    {
      params: t.Object({
        id: t.String({ format: "uuid" }),
      }),
      body: t.Object({
        change: t.Numeric(),
      }),
      detail: {
        summary: "Adjust product stock quantity",
      },
    }
  )
  .delete(
    "/:id",
    async ({ params, set }) => {
      const product = await prisma.product.findUnique({
        where: { id: params.id },
      });

      if (!product) {
        set.status = 404;
        return {
          message: "Product not found",
        };
      }

      if (product.quantity > 0) {
        set.status = 400;
        return {
          message: "ไม่สามารถลบสินค้าที่ยังมีอยู่ในสต็อกได้",
        };
      }

      await prisma.product.delete({
        where: { id: params.id },
      });

      return {
        message: "Product deleted",
      };
    },
    {
      params: t.Object({
        id: t.String({ format: "uuid" }),
      }),
      detail: {
        summary: "Delete inventory product",
      },
    }
  );
