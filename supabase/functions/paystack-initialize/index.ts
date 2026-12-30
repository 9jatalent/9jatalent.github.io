
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://9jatalent.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  try {
    if (req.method !== "POST") {
      return respond({ error: "Method not allowed" }, 405);
    }

    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required" }, 401);
    }

    const token = authorization.slice(7);

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey || !paystackKey) {
      return respond({ error: "Server configuration is incomplete" }, 500);
    }

    // Authenticate the customer.
    const supabase = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: userData, error: authError } =
      await supabase.auth.getUser(token);

    if (authError || !userData.user?.email) {
      return respond({ error: "Invalid customer session" }, 401);
    }

    const body = await req.json();
    const bookingId = body.booking_id;

    if (
      typeof bookingId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        bookingId
      )
    ) {
      return respond({ error: "A valid booking_id is required" }, 400);
    }

    // Prepare or retrieve the booking transaction.
    // This RPC checks that the authenticated customer owns the booking.
    const { data: rpcData, error: rpcError } = await supabase.rpc(
      "prepare_booking_payment",
      { p_booking_id: bookingId }
    );

    if (rpcError) {
      return respond({ error: "Could not prepare booking payment" }, 400);
    }

    const transaction = Array.isArray(rpcData) ? rpcData[0] : rpcData;

    if (!transaction?.transaction_id || !transaction?.payment_reference) {
      return respond({ error: "Invalid transaction response" }, 500);
    }

    if (
      transaction.transaction_status === "success"
    ) {
      return respond({ error: "This booking has already been paid" }, 409);
    }

    if (transaction.transaction_status !== "initialized") {
      return respond({
        error: "This payment is already being processed. Please contact support if it remains pending.",
        reference: transaction.payment_reference,
      }, 409);
    }

    const admin = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Claim the transaction once. This prevents duplicate initialization.
    const { data: claimed, error: claimError } = await admin
      .from("transactions")
      .update({ status: "processing" })
      .eq("id", transaction.transaction_id)
      .eq("status", "initialized")
      .select("id")
      .maybeSingle();

    if (claimError || !claimed) {
      return respond({
        error: "Payment is already being processed. Please try again later.",
      }, 409);
    }

    // Paystack expects the amount in kobo.
    const amountKobo = Number(transaction.payment_amount_ngn) * 100;

    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return respond({ error: "Invalid payment amount" }, 500);
    }

    const paystackResponse = await fetch(
      "https://api.paystack.co/transaction/initialize",
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${paystackKey}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          email: userData.user.email,
          amount: amountKobo,
          reference: transaction.payment_reference,
          metadata: {
            booking_id: bookingId,
            transaction_id: transaction.transaction_id,
          },
        }),
      }
    );

    const paystackResult = await paystackResponse.json();

    if (!paystackResponse.ok || !paystackResult.status) {
      // Do not reset to initialized automatically:
      // the provider's response may be ambiguous.
      return respond({
        error: "Paystack could not confirm payment initialization.",
        reference: transaction.payment_reference,
      }, 502);
    }

    const payment = paystackResult.data;

    if (
      payment.reference !== transaction.payment_reference ||
      !payment.authorization_url
    ) {
      return respond({ error: "Unexpected Paystack response" }, 502);
    }

    // Preserve existing provider_payload fields.
    const { data: existing, error: readError } = await admin
      .from("transactions")
      .select("provider_payload")
      .eq("id", transaction.transaction_id)
      .single();

    if (readError) {
      return respond({
        error: "Payment was initialized, but its record needs attention.",
        reference: transaction.payment_reference,
      }, 500);
    }

    const previousPayload =
      existing?.provider_payload &&
      typeof existing.provider_payload === "object" &&
      !Array.isArray(existing.provider_payload)
        ? existing.provider_payload
        : {};

    const { error: saveError } = await admin
      .from("transactions")
      .update({
        provider_payload: {
          ...previousPayload,
          paystack: {
            reference: payment.reference,
            access_code: payment.access_code,
            authorization_url: payment.authorization_url,
          },
        },
      })
      .eq("id", transaction.transaction_id)
      .eq("status", "processing");

    if (saveError) {
      return respond({
        error: "Payment was initialized, but its record needs attention.",
        reference: transaction.payment_reference,
      }, 500);
    }

    return respond({
      success: true,
      authorization_url: payment.authorization_url,
      reference: payment.reference,
    });

  } catch (_error) {
    return respond({ error: "An unexpected server error occurred" }, 500);
  }
});

