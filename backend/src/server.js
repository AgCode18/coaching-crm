import "dotenv/config";
import app from "./src/app.js";
import { testDbConnection, pool } from "./src/db/index.js";

const PORT = process.env.PORT || 5100;

const startServer = async () => {
  try {
    await testDbConnection();

    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error("Server startup failed:", error.message);
    await pool.end();
    process.exit(1);
  }
};

startServer();
