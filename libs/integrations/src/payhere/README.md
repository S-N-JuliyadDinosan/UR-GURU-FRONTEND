# PayHere Hosted Checkout Integration (`@ur/integrations/payhere`)

## Security Invariants
- **Backend-signed checkout parameters only**: Always request signed `formFields` from `POST /api/v1/payments/{orderId}/initiate` (`MVP-07-003`).
- **Never embed secrets on the client**: `merchant_secret` must never appear in Angular code, environment files, or API responses. `PayHereCheckoutService` throws immediately if `merchant_secret` is present or if `checkoutUrl` is not an HTTPS PayHere endpoint (`https://sandbox.payhere.lk/pay/checkout` or `https://www.payhere.lk/pay/checkout`).
- **Browser return URLs do not grant access**: Returning to `/student/payments?screen=PY-02` queries `GET /api/v1/payments/{paymentId}/status` (`MVP-07-005`). Enrollment becomes active only after the backend verifies PayHere's server-to-server `notify_url` webhook (`MVP-07-004`).
