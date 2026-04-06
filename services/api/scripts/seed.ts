import bcrypt from "bcryptjs";
import pg from "pg";
import "dotenv/config";

async function main() {
  const url = process.env.DATABASE_URL;
  if (!url) throw new Error("DATABASE_URL required");
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  try {
    const email = process.env.SEED_ADMIN_EMAIL ?? "admin@southside.local";
    const password = process.env.SEED_ADMIN_PASSWORD ?? "ChangeMe!123";
    const existing = await client.query(`SELECT id FROM users WHERE email = $1`, [
      email,
    ]);
    if ((existing.rowCount ?? 0) > 0) {
      console.log("Admin already exists, skipping seed");
      return;
    }
    const hash = await bcrypt.hash(password, 10);
    await client.query(
      `INSERT INTO users (email, password_hash, full_name, role) VALUES ($1,$2,$3,'admin')`,
      [email, hash, "System Admin"],
    );
    console.log("Seeded admin:", email);
  } finally {
    await client.end();
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
