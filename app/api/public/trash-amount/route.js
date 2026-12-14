import { getSupabaseAdmin } from "@/lib/supabaseAdmin";
import { dbTable } from "@/lib/dbTable";

const TRASH_TABLE = dbTable("trash");

export const dynamic = "force-dynamic";

export async function GET(req) {
  try {
    const { searchParams } = new URL(req.url);
    const paymentId = searchParams.get("payment_id");

    if (!paymentId) {
      return Response.json({ error: "payment_id required" }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();

    const { data, error } = await supabase
      .from(TRASH_TABLE)
      .select("amount")
      .eq("payment_id", paymentId)
      .limit(2);

    if (error) {
      throw new Error("Gagal membaca data sampah");
    }

    if ((data?.length || 0) > 1) throw new Error("Duplikasi data iuran sampah");
    const rawAmount = data?.[0]?.amount;
    if (data?.length && (rawAmount == null || String(rawAmount).trim() === "" || !Number.isFinite(Number(rawAmount)) || Number(rawAmount) < 0)) {
      throw new Error("Nominal iuran sampah tidak valid");
    }
    const trashAmount = data?.length ? Number(rawAmount) : 0;

    return Response.json({
      ok: true,
      trash_amount: trashAmount,
    });
  } catch (err) {
    console.error("PUBLIC TRASH AMOUNT ERROR:", err);
    return Response.json({ error: "Internal Server Error" }, { status: 500 });
  }
}