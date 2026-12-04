import express from "express";
import dotenv from "dotenv";
dotenv.config();
import { query } from "./config/db.js";
const app = express();
import cors from "cors";
const port = process.env.PORT || 5000;

import productRoutes from "./routes/productRoutes.js";
import categoryRoutes from "./routes/categoryRoutes.js";
import productImageRoutes from "./routes/productImageRoutes.js";
import cartRoutes from "./routes/cartRoutes.js";
import orderRoutes from "./routes/orderRoutes.js";
import contactRoutes from "./routes/contactRoutes.js";
import customOrdersRoutes from "./routes/customOrdersRoutes.js";
// auth
import session from "express-session";
import passport from "./config/passport.js";
import authRoutes from "./routes/authRoutes.js";

// admin
import adminOrderRoutes from "./routes/adminOrderRoutes.js";
// track and analysis
import trackRoutes from "./routes/trackRoute.js";
import analyticsRoutes from "./routes/analyticsRoutes.js";



const allowedOrigins = [
  "https://tome21.com",
  "https://www.tome21.com",
  "http://localhost:5173",
];

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) return callback(null, true);

      if (allowedOrigins.indexOf(origin) !== -1) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    credentials: true,
  }),
);

app.use(express.json());

app.get("/api", async (req, res) => {
  try {
    const result = await query("SELECT NOW()");
    res.json({
      message: "api running and Database connected",
      time: result.rows[0].now,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Database connection Failed" });
  }
});

// auth sessions

// it initialize the session by sending the cookie with name of connect.sid idk how tf is tis goes
app.set("trust proxy", 1);

app.use(
  session({
    name: "connect.sid",
    secret: process.env.SESSION_SECRET,
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 24 * 60 * 60 * 1000,
    },
  }),
);

app.use(passport.initialize());
app.use(passport.session());

app.use("/api/auth", authRoutes);

app.use("/api/products", productRoutes);
app.use("/api/categories", categoryRoutes);
app.use("/api/product-images", productImageRoutes);
app.use("/api/cart", cartRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/admin/orders", adminOrderRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/custom-orders", customOrdersRoutes);

app.use("/api/track", trackRoutes);
app.use("/api/admin/analytics", analyticsRoutes);


app.listen(port, () => {
  console.log(`server running`);
});
