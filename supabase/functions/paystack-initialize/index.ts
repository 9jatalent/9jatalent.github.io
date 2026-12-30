
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "https://9jatalent.github.io",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

Deno.serve(async (req: Request) => {
  const respond = (body: unknown, status = 200) =>
    new Response(JSON.stringify(body), {
      status,
      headers: {
        ...corsHeaders,
        "Content-Type": "application/json",
      },
    });

  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return respond({ error: "Method not allowed" }, 405);
  }

  try {
    const authorization = req.headers.get("Authorization");

    if (!authorization?.startsWith("Bearer ")) {
      return respond({ error: "Authentication required" }, 401);
    }

    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const paystackKey = Deno.env.get("PAYSTACK_SECRET_KEY");

    if (!supabaseUrl || !anonKey || !serviceKey || !paystackKey) {
      return respond({ error: "Server configuration is incomplete" }, 500);
    }

    const token = authorization.slice(7);

    // Authenticate the customer using their own session.
    const customerClient = createClient(supabaseUrl, anonKey, {
      global: {
        headers: { Authorization: authorization },
      },
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    const { data: userData, error: authError } =
      await customerClient.auth.getUser(token);

    if (authError || !userData.user?.email) {
      return respond({ error: "Invalid customer session" }, 401);
    }

    const body = await req.json();
    const bookingId = body?.booking_id;

    if (
      typeof bookingId !== "string" ||
      !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
        bookingId
      )
    ) {
      return respond({ error: "A valid booking_id is required" }, 400);
    }

    // The database determines the amount and checks booking ownership.
    const { data: rpcData, error: rpcError } =
      await customerClient.rpc("prepare_booking_payment", {
        p_booking_id: bookingId,
      });

    if (rpcError) {
      return respond({ error: "Could not prepare booking payment" }, 400);
    }

    const transaction = Array.isArray(rpcData) ? rpcData[0] : rpcData;

    if (
      !transaction?.transaction_id ||
      !transaction?.payment_reference
    ) {
      return respond({ error: "Invalid transaction response" }, 500);
    }

    if (transaction.transaction_status === "success") {
      return respond({ error: "This booking has already been paid" }, 409);
    }

    if (transaction.transaction_status !== "initialized") {
      return respond({
        error: "This payment is already being processed. Please contact support if it remains pending.",
        reference: transaction.payment_reference,
      }, 409);
    }

    const amountKobo = Number(transaction.payment_amount_ngn) * 100;

    if (!Number.isSafeInteger(amountKobo) || amountKobo <= 0) {
      return respond({ error: "Invalid payment amount" }, 500);
    }

    // Server-side client. Never expose this key to the browser.
    const admin = createClient(supabaseUrl, serviceKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    });

    // Atomically claim this transaction once.
    const { data: claimed, error: claimError } = await admin
      .from("transactions")
      .update({ status: "processing" })
      .eq("id", transaction.transaction_id)
      .eq("status", "initialized")
      .select("id")
      .maybeSingle();

    if (claimError || !claimed) {
      return respond({
        error: "Payment is already being processed.",
        reference: transaction.payment_reference,
      }, 409);
    }

    // Initialize payment with Paystack.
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
          currency: "NGN",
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
      return respond({
        error: "Paystack did not confirm initialization.",
        reference: transaction.payment_reference,
      }, 502);
    }

    const payment = paystackResult.data;

    if (
      payment?.reference !== transaction.payment_reference ||
      typeof payment?.authorization_url !== "string" ||
      typeof payment?.access_code !== "string"
    ) {
      return respond({ error: "Unexpected Paystack response" }, 502);
    }

    // Save Paystack details using the restricted database helper.
    const { data: saved, error: saveError } = await admin.rpc(
      "save_paystack_initialization",
      {
        p_transaction_id: transaction.transaction_id,
        p_reference: payment.reference,
        p_access_code: payment.access_code,
        p_authorization_url: payment.authorization_url,
      }
    );

    if (saveError || saved !== true) {
      return respond({
        error: "Payment was initialized but its details could not be saved. Contact support.",
        reference: transaction.payment_reference,
      }, 500);
    }

    return respond({
      success: true,
      authorization_url: payment.authorization_url,
      reference: payment.reference,
    });

  } catch (_error) {
    return respond({
      error: "Payment initialization could not be completed. Contact support before retrying.",
    }, 500);
  }
});
