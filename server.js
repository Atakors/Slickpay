import express from 'express';
import axios from 'axios';
import cors from 'cors';
import 'dotenv/config';

// Ensure the secret key is loaded
const SLICKPAY_SECRET_KEY = process.env.SLICKPAY_SECRET_KEY;
if (!SLICKPAY_SECRET_KEY) {
  console.error("FATAL ERROR: SLICKPAY_SECRET_KEY is not defined in your .env file.");
  process.exit(1);
}

const app = express();
const PORT = process.env.PORT || 3001;

// Middleware
app.use(cors()); // Enable Cross-Origin Resource Sharing for your frontend
app.use(express.json()); // Enable parsing of JSON request bodies

// Health check endpoint
app.get('/', (req, res) => {
  res.send('Slickpay Backend Server is running!');
});

// API endpoint to create a payment link
app.post('/api/create-payment', async (req, res) => {
  try {
    const { amount, orderId } = req.body;

    if (!amount || !orderId) {
      return res.status(400).json({ error: 'Amount and Order ID are required.' });
    }

    console.log(`[Backend] Received request to create payment for order ${orderId} with amount ${amount} DA.`);

    // Make the actual API call to Slickpay
    const slickpayResponse = await axios.post(
      'https://api.slick-pay.com/v2/invoices/create',
      {
        "amount": amount,
        "description": `Image Generation for Order #${orderId}`,
        "currency": "DZD",
        "paymentMethods": ["BARIDIMOB"],
        "customer": {
          "name": "Image Gen Customer",
          "email": "customer@example.com" // In a real app, you'd collect this
        }
      },
      {
        headers: {
          'Authorization': `Bearer ${SLICKPAY_SECRET_KEY}`,
          'Content-Type': 'application/json'
        }
      }
    );

    // Extract the payment URL from the Slickpay response
    const paymentUrl = slickpayResponse.data.payment_url;

    if (!paymentUrl) {
        console.error("[Backend] Slickpay response did not contain a payment_url:", slickpayResponse.data);
        throw new Error("Could not retrieve payment URL from Slickpay.");
    }
    
    console.log(`[Backend] Successfully created payment link: ${paymentUrl}`);

    // Send the secure payment URL back to the frontend
    res.json({ paymentUrl });

  } catch (error) {
    // Log detailed error information
    const errorMessage = error.response?.data?.message || error.message;
    console.error('[Backend] Slickpay API Error:', errorMessage);
    res.status(500).json({ error: `Failed to create payment link: ${errorMessage}` });
  }
});

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));