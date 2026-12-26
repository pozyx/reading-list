import { createApp } from "./app.js";
import { BookService } from "./books.js";
import { openDatabase } from "./database.js";

const port = Number(process.env.PORT ?? 3000);
const file = process.env.DATABASE_FILE ?? "reading-list.db";

createApp(new BookService(openDatabase(file))).listen(port, () => {
  console.log(`Reading list: http://localhost:${port}`);
});
