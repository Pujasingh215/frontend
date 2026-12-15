const express = require("express");
const cors = require("cors");
require("./connection");

const UserRouter = require("./routers/UserRouter");
const QrRouter = require("./routers/QrRouter");
const RedirectRouter = require("./routers/RedirectRouter");
const AnalyticsRouter = require("./routers/AnalyticsRouter");

const app = express();
const port = process.env.PORT || 5000;

app.set("trust proxy", true);

app.use(
  cors({
    origin: ["http://localhost:3000", "http://127.0.0.1:3000"],
    credentials: true,
  })
);
app.use(express.json());

app.get("/", (req, res) => {
  res.json({ status: "ok", service: "PulseQR Dynamic QR & Analytics API" });
});

app.use("/user", UserRouter);
app.use("/qr", QrRouter);
app.use("/r", RedirectRouter);
app.use("/analytics", AnalyticsRouter);

app.listen(port, () => {
  console.log(`Server started on http://localhost:${port}`);
});
