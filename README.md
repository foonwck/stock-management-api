# stock-management-api

REST API for inventory management, built with [Bun](https://bun.sh), [Elysia](https://elysiajs.com), [Prisma](https://prisma.io), and [Supabase](https://supabase.com) (PostgreSQL).

---

## Stack

| Layer      | Technology            |
|------------|-----------------------|
| Runtime    | Bun                   |
| Framework  | Elysia v1             |
| ORM        | Prisma v6             |
| Database   | Supabase (PostgreSQL) |

---

## Getting started

### 1. Install dependencies

```bash
bun install
```

### 2. Configure environment

Copy `.env.example` to `.env` and fill in your Supabase credentials:

```bash
cp .env.example .env
```

Find the connection strings in Supabase dashboard under
**Project Settings -> Database -> Connection string** (URI tab).

| Variable       | Where to find it                              |
|----------------|-----------------------------------------------|
| `DATABASE_URL` | Pooler URL - port `6543` (Transaction mode)  |
| `DIRECT_URL`   | Direct URL - port `5432`                     |

### 3. Generate Prisma client

```bash
bun run prisma:generate
```

### 4. Push schema to Supabase

```bash
bun run db:push        # quick apply without migration history
# or
bun run db:migrate     # create migration history
```

### 5. Start the dev server

```bash
bun run dev
```

The API listens on http://localhost:3000 by default.

---

## Endpoints

| Method   | Path                    | Description                                  |
|----------|-------------------------|----------------------------------------------|
| `GET`    | `/inventory`            | List all products (A-Z by name)              |
| `GET`    | `/inventory?low_stock=true` | List only low-stock products (`quantity <= 10`) |
| `POST`   | `/inventory`            | Create a product                             |
| `PATCH`  | `/inventory/:id/adjust` | Adjust stock using `change` delta            |
| `DELETE` | `/inventory/:id`        | Delete product (allowed only when quantity = 0) |

### Request / Response examples

**POST `/inventory`**
```json
{ "name": "Notebook", "sku": "NB-001", "zone": "A1", "quantity": 30 }
```

**PATCH `/inventory/:id/adjust`**
```json
{ "change": -5 }
```

---

## Validation and business rules

- `name`, `sku`, `zone` must be non-empty strings.
- `quantity` must be numeric and defaults to `0` when omitted.
- `PATCH /inventory/:id/adjust` computes stock as `current + change`.
- Stock cannot become negative.
- `DELETE /inventory/:id` returns `400` if `quantity > 0` with message:
   `ไม่สามารถลบสินค้าที่ยังมีอยู่ในสต็อกได้`

---

## Prisma model

`Product`
- `id`: String (UUID)
- `name`: String
- `sku`: String (unique)
- `quantity`: Int (default `0`)
- `zone`: String
- `createdAt`: DateTime
- `updatedAt`: DateTime

---

## Environment variables

| Variable       | Required | Default | Description                      |
|----------------|----------|---------|----------------------------------|
| `DATABASE_URL` | yes      | -       | Prisma pooled connection string  |
| `DIRECT_URL`   | yes      | -       | Prisma direct connection string  |
| `PORT`         | no       | `3000`  | Port the server listens on       |
