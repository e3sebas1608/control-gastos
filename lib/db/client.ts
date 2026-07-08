import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "./schema";

// postgres.js conecta de forma perezosa: no golpea la red hasta la primera
// query, así que es seguro construir el cliente sin DATABASE_URL en tiempo
// de build (build de Next.js importa este módulo al recolectar datos de
// rutas dinámicas).
const client = postgres(process.env.DATABASE_URL ?? "", { prepare: false });

export const db = drizzle(client, { schema });
