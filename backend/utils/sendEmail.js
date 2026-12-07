const sendEmail = async (email, otp) => {
  const response = await fetch(
    "https://api.brevo.com/v3/smtp/email",
    {
      method: "POST",
      headers: {
        "api-key": process.env.BREVO_API_KEY,
        "Content-Type": "application/json",
        accept: "application/json",
      },
      body: JSON.stringify({
        sender: {
          name: process.env.SENDER_NAME,
          email: process.env.SENDER_EMAIL,
        },
        to: [{ email: email }],
        subject: "NexCart - Verify Your Email Address",

htmlContent: `
<div style="background:#f4f4f5;padding:25px 10px;
            font-family:Arial,sans-serif;color:#333;">

  <div style="max-width:550px;margin:auto;
              background:#ffffff;border-radius:12px;
              overflow:hidden;">

    <!-- Header -->
    <div style="background:#a51039;padding:25px;
                text-align:center;color:#ffffff;">
      <h1 style="margin:0;font-size:32px;">NexCart</h1>
      <p style="margin:8px 0 0;font-size:13px;">
        Your Shopping Destination
      </p>
    </div>

    <!-- Email Content -->
    <div style="padding:30px;">

      <h2 style="text-align:center;color:#222;">
        Verify Your Email Address
      </h2>

      <p>Hello,</p>

      <p style="line-height:1.7;">
        Thank you for choosing NexCart! Please use
        the verification code below to securely
        access your account.
      </p>

      <!-- OTP Box -->
      <div style="background:#fdf0f3;
                  border-radius:8px;padding:25px;
                  text-align:center;margin:25px 0;">

        <p style="font-size:12px;color:#a51039;
                  font-weight:bold;margin:0;">
          YOUR VERIFICATION CODE
        </p>

        <h1 style="font-size:35px;letter-spacing:7px;
                   color:#a51039;margin:15px 0 0;">
          ${otp}
        </h1>

      </div>

      <p style="font-size:14px;line-height:1.6;">
        For your security, please do not share
        this code with anyone.
      </p>

      <hr style="border:0;border-top:1px solid #ddd;
                 margin:25px 0;">

      <p style="font-size:13px;color:#777;
                line-height:1.6;">
        If you did not request this code,
        you can safely ignore this email.
      </p>

      <p>
        Best regards,<br>
        <strong>Team NexCart</strong>
      </p>

    </div>

    <!-- Footer -->
    <div style="background:#191919;color:#ffffff;
                padding:20px;text-align:center;">

      <p style="font-size:12px;margin:0;">
        &copy; ${new Date().getFullYear()} NexCart.
        All rights reserved.
      </p>

      <p style="font-size:11px;color:#aaa;">
        This is an automated email.
        Please do not reply.
      </p>

    </div>

  </div>
</div>
`,
      }),
    }
  );

  const data = await response.json();

  if (!response.ok) {
    console.error("Brevo API Error:", data);
    throw new Error("Failed to send OTP email");
  }

  console.log("OTP email sent successfully");
};

module.exports = sendEmail;