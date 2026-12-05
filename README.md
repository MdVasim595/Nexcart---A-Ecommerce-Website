# NexCart

## Local development

1. Start a local MongoDB service.
2. Copy `backend/.env.example` to `backend/.env`, then set real development email credentials, Razorpay test keys, webhook secret, admin email, and an admin password hash. The backend intentionally refuses to start with example credentials.
3. Copy `frontend/.env.example` to `frontend/.env`.
4. Run `npm start` from `backend/` and `npm run dev` from `frontend/`.

## Production setup

1. Copy `backend/.env.example` to `backend/.env` and replace every placeholder. The example uses safe dummy values. Rotate any MongoDB or Razorpay credentials previously committed in the example file before deploying; removing them from the current file does not remove them from Git history.
2. Generate a long JWT secret:
   `node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"`
3. Generate the admin password hash from `backend/`:
   `npm run hash-admin-password -- "your-long-unique-password"`
4. Set `FRONTEND_ORIGINS` to the exact HTTPS frontend origin. Separate multiple origins with commas.
5. In Razorpay Dashboard, enable automatic capture and create a webhook pointing to:
   `https://YOUR_API_DOMAIN/api/payment/webhook`
6. Subscribe the webhook to `payment.captured` and `payment.failed`, then place its secret in `RAZORPAY_WEBHOOK_SECRET`. This must be different from the API key secret.
7. Set frontend `VITE_API_URL` to `https://YOUR_API_DOMAIN/api`. The Razorpay key is returned by the authenticated order endpoint, so no frontend Razorpay environment variable is needed.
8. Deploy both services behind HTTPS, keep MongoDB network access restricted to the backend, and run `npm audit --omit=dev` during CI/deploys.
9. Set a real stock quantity for every existing product in the admin panel. Products without an explicit stock count are treated as unavailable.
10. Configure and verify production email, shipping, tax, and customer return/refund policies for the markets where you sell.
11. Reseller commissions become available once an order is delivered and paid. Marking a COD order as delivered also records it as paid. Review payout requests under **Admin → Payouts** and transfer funds manually before selecting **Mark paid**. Payout submission and review use MongoDB transactions, so run the backend against Atlas or a transaction-capable MongoDB replica set.

## Verification

Run `npm run build` and `npm run lint` in `frontend/`. Run `npm audit --omit=dev` and `node --check server.js` in `backend/`.

Before going live, complete a Razorpay test-mode payment, verify the order becomes `Paid`, test a failed payment, and confirm signed webhook delivery in the Razorpay Dashboard.
