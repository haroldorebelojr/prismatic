import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db } from "../src/db";

migrate(db, { migrationsFolder: "./drizzle" })
  .then(() => {
    console.log("✓ Banco de dados atualizado");
    process.exit(0);
  })
  .catch((e) => {
    console.error(e);
    process.exit(1);
  });
