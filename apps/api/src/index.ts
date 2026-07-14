import "dotenv/config";
import express from "express";
import cors from "cors";
import { casesRouter } from "./routes/cases.js";
import { getFactifyMode } from "./services/factify.js";

const app = express();
const port = Number(process.env.PORT || 8787);

app.use(cors());
app.use(express.json({ limit: "2mb" }));
app.use(casesRouter);

app.listen(port, () => {
  console.log(`Passport fill API on http://0.0.0.0:${port}`);
  console.log(`Factify mode: ${getFactifyMode()}`);
});
