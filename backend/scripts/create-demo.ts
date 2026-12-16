// Adds the read-only demo account behind the dashboard's "Try the demo"
// button. Run it only on a showcase database, never on a client's.
//   npm run demo:create
import { createDemoAccount } from "../src/admin/demo";
import { connectDatabase, disconnectDatabase } from "../src/db/connect";

const uri = process.env.MONGODB_URI;
if (!uri) throw new Error("Set MONGODB_URI in backend/.env");

try {
  await connectDatabase(uri);
  await createDemoAccount();
  console.log("Demo account ready: the dashboard now shows 'Try the demo'.");
} finally {
  await disconnectDatabase();
}
