require("dotenv").config();

const express = require("express");
const cors = require("cors");
const Stripe = require("stripe");

const app = express();
app.use(cors());
app.use(express.json());

const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
if (!stripeSecretKey) {
  throw new Error("Missing STRIPE_SECRET_KEY in environment");
}
const stripe = new Stripe(stripeSecretKey);

app.get("/health", (_, res) => {
  res.json({ ok: true, service: "stripe-backend" });
});

app.post("/create-payment-intent", async (req, res) => {
  try {
    const { amount, currency } = req.body;

    if (amount == null || !currency) {
      return res.status(400).json({ error: "amount and currency are required" });
    }

    const parsedAmount = Number(amount);
    if (!Number.isFinite(parsedAmount) || parsedAmount <= 0) {
      return res.status(400).json({ error: "amount must be a positive number" });
    }

    const amountInMinorUnits = Math.round(parsedAmount * 100); // 29 MXN => 2900

    const paymentIntent = await stripe.paymentIntents.create({
      amount: amountInMinorUnits,
      currency: String(currency).toLowerCase(),
      automatic_payment_methods: { enabled: true }
    });

    return res.json({
      clientSecret: paymentIntent.client_secret
    });
  } catch (error) {
    return res.status(500).json({
      error: error?.message || "Failed to create payment intent"
    });
  }
});

const port = Number(process.env.PORT || 8787);
app.listen(port, () => {
  console.log(`Stripe backend running at http://localhost:${port}`);
});
