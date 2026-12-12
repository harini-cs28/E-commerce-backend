require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");

const app = express();

const productRouter = require("./routes/product");
const categoryRouter = require("./routes/category");
const cartRouter = require("./routes/cart");
const authRouter = require("./routes/auth");
const orderRouter = require("./routes/order");
const profileRouter = require("./routes/profile");
const inventoryRouter = require("./routes/inventory");

app.use(express.json());
app.use(cors());

app.use((req, res, next) => {
  console.log(`${req.method} ${req.url}`);
  next();
});

connectDB()
  .then(() => {
    app.listen(process.env.PORT, () => {
      console.log(`Server running at http://localhost:${process.env.PORT}`);
    })
    .catch((err) => {
      console.error("Failed to start server after DB connection:", err.message);
    });
  })
  .catch((err) => {
    console.error("Mongoose connection error:", err.message);
  });

/* ROUTES */

app.use("/products", productRouter);
app.use("/categories", categoryRouter);
app.use("/cart", cartRouter);
app.use("/auth", authRouter);
app.use("/orders", orderRouter);
app.use("/profile", profileRouter);
app.use("/inventory", inventoryRouter);

/* HOME */

app.get("/", (req, res) => {
  res.json({ message: "E-commerce API Running" });
});