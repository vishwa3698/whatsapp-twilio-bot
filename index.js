const express = require("express");
const bodyParser = require("body-parser");
const twilio = require("twilio");

const app = express();
app.use(bodyParser.urlencoded({ extended: false }));

// To track conversation state per user
const sessions = {};

app.post("/whatsapp", (req, res) => {
  const from = req.body.From; // WhatsApp number
  const msg = req.body.Body.trim().toLowerCase();
  const twiml = new twilio.twiml.MessagingResponse();

  // If no session exists, start new session
  if (!sessions[from]) {
    // Check if greeting
    if (["hi", "hii", "hello", "hey"].includes(msg)) {
      sessions[from] = { state: "WAIT_NAME", data: {} };
      twiml.message(
        "Hello 😊 Welcome!\n\n" +
        "Please tell me your name:"
      );
    } else {
      // Rule-based fallback for free
      if (msg.includes("price") || msg.includes("cost")) {
        twiml.message("💰 Pricing starts from ₹999. Want details?");
      } else if (msg.includes("product") || msg.includes("catalog")) {
        twiml.message("🛍️ We offer quality products. Want details?");
      } else if (msg.includes("contact") || msg.includes("phone")) {
        twiml.message("📞 Call us at 9xxxxxxxxx");
      } else {
        twiml.message("Please say Hi to start the conversation.");
      }
    }
  } else {
    const session = sessions[from];

    switch (session.state) {
      case "WAIT_NAME":
        session.data.name = msg;
        session.state = "WAIT_PHONE";
        twiml.message(`Thanks ${msg}! Please share your phone number:`);
        break;

      case "WAIT_PHONE":
        session.data.phone = msg;
        session.state = "WAIT_REQ";
        twiml.message("Got it! Now tell me your requirement:");
        break;

      case "WAIT_REQ":
        session.data.requirement = msg;
        twiml.message(
          `Thank you ${session.data.name}! We have recorded your request. We will contact you soon.`
        );
        // Log lead in console
        console.log("Lead captured:", session.data);
        // Reset session
        delete sessions[from];
        break;

      default:
        twiml.message("Something went wrong. Please say Hi to start again.");
        delete sessions[from];
        break;
    }
  }

  res.type("text/xml");
  res.send(twiml.toString());
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
