
import "dotenv/config";
import app from "./src/app.js";

// Server
const PORT = process.env.PORT || 5100;

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
