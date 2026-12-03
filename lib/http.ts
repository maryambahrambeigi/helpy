export function json(data: unknown, status = 200) {
  return Response.json(data, {
    status,
    headers: { "Cache-Control": "no-store" },
  });
}

export async function authJson(run: () => Promise<{ status?: number; body: unknown }>) {
  try {
    const result = await run();
    return json(result.body, result.status ?? 200);
  } catch (error) {
    if (error instanceof Error && error.message === "database_not_configured") {
      return json(
        { error: "database_not_configured", message: "Set DATABASE_URL to a Postgres connection string." },
        503,
      );
    }
    console.error(error);
    return json({ error: "unavailable" }, 500);
  }
}

export async function dbJson<T>(load: () => Promise<T>) {
  try {
    return json(await load());
  } catch (error) {
    if (error instanceof Error && error.message === "database_not_configured") {
      return json(
        { error: "database_not_configured", message: "Set DATABASE_URL to a Postgres connection string." },
        503,
      );
    }
    console.error(error);
    return json({ error: "unavailable" }, 500);
  }
}
