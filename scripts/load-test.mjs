
import pg from "pg";
import crypto from "node:crypto";
import "dotenv/config";

const { Pool } = pg;

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: { rejectUnauthorized: false },
});

const TEST_ID = crypto.randomUUID();
const TOTAL = 10000;
const BATCH_SIZE = 500;
const insertedIds = [];

try {
  console.log("Starting 10,000 attendee load test...");

  const start = performance.now();

  for (let offset = 0; offset < TOTAL; offset += BATCH_SIZE) {
    const count = Math.min(BATCH_SIZE, TOTAL - offset);
    const values = [];
    const placeholders = [];

    for (let i = 0; i < count; i++) {
      const index = offset + i;
      const position = i * 3;

      values.push(
        `Load Test ${TEST_ID} ${index}`,
        `load-${TEST_ID}-${index}@example.test`,
        "9999999999"
      );

      placeholders.push(
        `($${position + 1}, $${position + 2}, $${position + 3})`
      );
    }

    const result = await pool.query(
      `INSERT INTO attendees (full_name, email, phone)
       VALUES ${placeholders.join(", ")}
       RETURNING attendee_id`,
      values
    );

    insertedIds.push(...result.rows.map(row => row.attendee_id));

    console.log(`Inserted ${insertedIds.length}/${TOTAL}`);
  }

  const elapsed = performance.now() - start;

  console.log("\nLOAD TEST RESULTS");
  console.log("Records inserted:", insertedIds.length);
  console.log("Insertion time:", `${(elapsed / 1000).toFixed(2)} seconds`);
  console.log(
    "Insertion rate:",
    `${(insertedIds.length / (elapsed / 1000)).toFixed(0)} records/second`
  );

} catch (error) {
  console.error("Load test failed:", error.message);

} finally {
  if (insertedIds.length > 0) {
    try {
      const cleanup = await pool.query(
        `DELETE FROM attendees WHERE attendee_id = ANY($1::int[])`,
        [insertedIds]
      );

      console.log("Temporary test records deleted:", cleanup.rowCount);
    } catch (cleanupError) {
      console.error(
        "IMPORTANT: Cleanup failed. Test attendee IDs:",
        insertedIds,
        cleanupError.message
      );
    }
  }

  await pool.end();
}
