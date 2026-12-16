import { asActor, sql } from "@/lib/db";
import { nid } from "@/server/auth";

const service = { id: "", role: "service" };
const MINIMUM_PAYOUT = 5000;

async function requireAdmin(actorId: string) {
  const rows = await asActor(service, () => sql<{ id: string; name: string; role: string }>("select id, name, role from users where id = $1", [actorId]));
  if (rows[0]?.role !== "admin") throw new Error("Only an administrator can process instructor payouts.");
  return rows[0];
}

export async function resolveFlutterwaveAccount(bankCode: string, accountNumber: string): Promise<string> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave is not configured. Bank accounts cannot be verified yet.");
  const response = await fetch("https://api.flutterwave.com/v3/accounts/resolve", {
    method: "POST",
    headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
    body: JSON.stringify({ account_bank: bankCode, account_number: accountNumber }),
  });
  const body = await response.json() as { status?: string; message?: string; data?: { account_name?: string; account_number?: string } };
  if (!response.ok || body.status !== "success" || !body.data?.account_name || body.data.account_number !== accountNumber) {
    throw new Error(body.message || "Flutterwave could not verify this bank account.");
  }
  return body.data.account_name;
}

async function flutterwaveTransferFee(amount: number): Promise<number> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave is not configured.");
  const url = new URL("https://api.flutterwave.com/v3/transfers/fee");
  url.searchParams.set("amount", String(amount));
  url.searchParams.set("currency", "NGN");
  url.searchParams.set("type", "account");
  const response = await fetch(url, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await response.json() as { status?: string; message?: string; data?: Array<{ currency?: string; fee?: number }> };
  const fee = body.data?.find((item) => item.currency === "NGN")?.fee;
  if (!response.ok || body.status !== "success" || fee == null || !Number.isFinite(Number(fee))) {
    throw new Error(body.message || "Flutterwave could not quote the bank-transfer fee.");
  }
  return Math.ceil(Number(fee));
}

async function recordAudit(actor: string, action: string, target: string) {
  await asActor(service, () => sql("insert into audit_log (id, actor_name, action, target) values ($1,$2,$3,$4)", [nid(), actor, action, target]));
}

async function failPreparingPayout(payoutId: string, reason: string, fee?: number, amount?: number) {
  await asActor(service, () => sql(
    `with changed as (
       update instructor_payouts
       set status = 'failed', failure_reason = $2,
           transfer_fee = coalesce($3, transfer_fee),
           transfer_amount = coalesce($4, transfer_amount)
       where id = $1 and status = 'preparing'
       returning id
     ),
     released as (
       update instructor_earnings set status = 'pending', payout_id = null
       where payout_id in (select id from changed)
       returning id
     )
     select id from changed`,
    [payoutId, reason, fee ?? null, amount ?? null],
  ));
}

export async function createInstructorPayout(actorId: string, instructorId: string, callbackUrl: string) {
  const admin = await requireAdmin(actorId);
  const instructors = await asActor(service, () => sql<{
    id: string; name: string; role: string; payout_bank_code: string; payout_account_number: string;
    payout_account_name: string; payout_account_verified_at: string | null; payout_branch_code: string;
  }>("select id, name, role, payout_bank_code, payout_account_number, payout_account_name, payout_account_verified_at, payout_branch_code from users where id = $1", [instructorId]));
  const instructor = instructors[0];
  if (!instructor || instructor.role !== "instructor") throw new Error("That account is not an approved instructor.");
  if (!instructor.payout_bank_code || !/^\d{10}$/.test(instructor.payout_account_number) || !instructor.payout_account_verified_at) {
    throw new Error("The instructor must add and verify a Nigerian bank account before payout.");
  }

  const selectedBank = (await listFlutterwaveBanks()).find((bank) => bank.code === instructor.payout_bank_code);
  if (!selectedBank) throw new Error("The instructor's bank is not available in Flutterwave. Ask them to select a supported bank again.");
  if (selectedBank.hasBranches) {
    if (!instructor.payout_branch_code) throw new Error("This bank requires a branch. Ask the instructor to select their bank branch.");
    const branches = await listFlutterwaveBranches(selectedBank.id);
    if (!branches.some((branch) => branch.code === instructor.payout_branch_code)) throw new Error("The instructor's saved bank branch is no longer valid. Ask them to select it again.");
  }
  const currentName = await resolveFlutterwaveAccount(instructor.payout_bank_code, instructor.payout_account_number);
  if (currentName.trim().toLowerCase() !== instructor.payout_account_name.trim().toLowerCase()) {
    await asActor(service, () => sql("update users set payout_account_name = $2, payout_account_verified_at = now() where id = $1", [instructorId, currentName]));
    throw new Error("The bank account name has changed. Ask the instructor to review and save their bank details before paying.");
  }

  const payoutId = nid();
  const transferReference = `SKP-${nid()}`;
  const claimed = await asActor(service, () => sql<{ id: string }>(`
    with eligible as materialized (
      select e.id, e.amount_naira
      from instructor_earnings e
      join payments p on p.id = e.payment_id
      where e.instructor_id = $2 and e.status = 'pending' and e.payout_id is null
        and e.eligible_on <= now() and p.status = 'paid' and p.mode = 'flutterwave'
      order by e.eligible_on, e.created_at
      for update of e skip locked
    ),
    batch as (
      insert into instructor_payouts (id, instructor_id, gross_amount, status, transfer_reference)
      select $1, $2, sum(amount_naira), 'preparing', $3 from eligible
      having coalesce(sum(amount_naira), 0) >= $4
      returning id
    )
    update instructor_earnings
    set status = 'processing', payout_id = $1
    where id in (select id from eligible) and exists (select 1 from batch)
    returning id
  `, [payoutId, instructorId, transferReference, MINIMUM_PAYOUT]));
  if (!claimed.length) throw new Error("No eligible instructor balance of at least ₦5,000 is available for payout.");

  const payoutRows = await asActor(service, () => sql<{ gross_amount: number }>("select gross_amount from instructor_payouts where id = $1", [payoutId]));
  const grossAmount = Number(payoutRows[0]?.gross_amount ?? 0);
  let fee: number;
  let transferAmount: number;
  try {
    fee = await flutterwaveTransferFee(grossAmount);
    transferAmount = grossAmount - fee;
    // Re-quote against the final transfer amount so fee bands do not cause
    // the instructor's total debit to exceed their gross share.
    for (let attempt = 0; attempt < 3; attempt++) {
      const adjustedFee = await flutterwaveTransferFee(transferAmount);
      if (adjustedFee === fee) break;
      fee = adjustedFee;
      transferAmount = grossAmount - fee;
    }
  } catch (error) {
    await failPreparingPayout(payoutId, error instanceof Error ? error.message : "Flutterwave fee quote failed.");
    throw error;
  }
  try {
    if (transferAmount < 1) {
      await failPreparingPayout(payoutId, "Transfer fee exceeds the instructor share.", fee, transferAmount);
      throw new Error("The transfer fee is greater than the instructor's available share.");
    }
    const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
    const response = await fetch("https://api.flutterwave.com/v3/transfers", {
      method: "POST",
      headers: { Authorization: `Bearer ${secret}`, "Content-Type": "application/json" },
      body: JSON.stringify({
        account_bank: instructor.payout_bank_code,
        account_number: instructor.payout_account_number,
        ...(instructor.payout_branch_code ? { destination_branch_code: instructor.payout_branch_code } : {}),
        beneficiary_name: instructor.payout_account_name,
        amount: transferAmount,
        currency: "NGN",
        reference: transferReference,
        callback_url: callbackUrl,
        narration: `SkillKonnect instructor payout ${transferReference}`,
      }),
    });
    const body = await response.json() as { status?: string; message?: string; data?: { id?: number; status?: string; fee?: number } };
    if (response.status >= 500 || (response.ok && body.status === "success" && !body.data?.id)) {
      throw new Error(body.message || "Flutterwave's transfer response is uncertain. Check the transfer reference in Flutterwave Dashboard before retrying.");
    }
    if (!response.ok || body.status !== "success") {
      await failPreparingPayout(payoutId, body.message || "Flutterwave rejected the transfer.", fee, transferAmount);
      throw new Error(body.message || "Flutterwave did not accept the instructor transfer.");
    }
    const transfer = body.data;
    if (!transfer?.id) throw new Error("Flutterwave returned an incomplete transfer response. Check the transfer reference before retrying.");
    const providerStatus = String(transfer.status ?? "NEW").toUpperCase();
    const status = providerStatus === "SUCCESSFUL" ? "paid" : providerStatus === "FAILED" ? "failed" : "processing";
    const applied = await asActor(service, () => sql<{ status: string }>(
      `with changed as (
         update instructor_payouts
         set status = $2, transfer_fee = $3, transfer_amount = $4, transfer_id = $5,
             provider_status = $6, paid_at = case when $2 = 'paid' then now() else paid_at end
         where id = $1 and status = 'preparing'
         returning id, status
       ),
       earnings as (
         update instructor_earnings
         set status = case when (select status from changed) = 'paid' then 'paid' else 'pending' end,
             payout_id = case when (select status from changed) = 'failed' then null else payout_id end
         where payout_id = $1 and (select status from changed) in ('paid', 'failed')
         returning id
       )
       select status from changed`,
      [payoutId, status, Number(transfer.fee ?? fee), transferAmount, String(transfer.id), providerStatus],
    ));
    if (!applied.length) {
      const latest = await asActor(service, () => sql<{ status: string }>("select status from instructor_payouts where id = $1", [payoutId]));
      if (latest[0]?.status === "paid" || latest[0]?.status === "failed") {
        await recordAudit(admin.name, "Initiated instructor payout", transferReference);
        return { status: latest[0].status, reference: transferReference, amount: transferAmount, fee: Number(transfer.fee ?? fee) };
      }
      throw new Error("The payout changed while Flutterwave was processing it. Review its current status before retrying.");
    }
    await recordAudit(admin.name, "Initiated instructor payout", transferReference);
    if (status === "failed") throw new Error("Flutterwave reported that the transfer failed. The eligible balance is available for a later retry.");
    return { status, reference: transferReference, amount: transferAmount, fee: Number(transfer.fee ?? fee) };
  } catch (error) {
    const rows = await asActor(service, () => sql<{ status: string }>("select status from instructor_payouts where id = $1", [payoutId]));
    if (rows[0]?.status === "preparing") {
      await asActor(service, () => sql("update instructor_payouts set status = 'needs_review', failure_reason = $2 where id = $1", [payoutId, error instanceof Error ? error.message : "Transfer response could not be confirmed."]));
    }
    throw error;
  }
}

export async function refreshInstructorPayout(actorId: string, payoutId: string) {
  const admin = await requireAdmin(actorId);
  const rows = await asActor(service, () => sql<{ id: string; status: string; transfer_id: string | null; transfer_reference: string }>("select id, status, transfer_id, transfer_reference from instructor_payouts where id = $1", [payoutId]));
  const payout = rows[0];
  if (!payout) throw new Error("Payout not found.");
  // Paid and failed are terminal states. Never let a later refresh reverse them.
  if (payout.status === "paid" || payout.status === "failed") return payout.status.toUpperCase();
  if (!payout.transfer_id) throw new Error("This payout has no Flutterwave transfer ID. It needs manual review in Flutterwave Dashboard using reference " + payout.transfer_reference + ".");
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  const response = await fetch(`https://api.flutterwave.com/v3/transfers/${encodeURIComponent(payout.transfer_id)}`, { headers: { Authorization: `Bearer ${secret}` } });
  const body = await response.json() as { status?: string; message?: string; data?: { status?: string; fee?: number } };
  const transferData = body.data;
  if (!response.ok || body.status !== "success" || !transferData?.status) throw new Error(body.message || "Flutterwave could not retrieve the transfer status.");
  const providerStatus = transferData.status.toUpperCase();
  const nextStatus = providerStatus === "SUCCESSFUL" ? "paid" : providerStatus === "FAILED" ? "failed" : payout.status;
  await asActor(service, () => sql(
    `with changed as (
       update instructor_payouts
       set status = $2, provider_status = $3,
           transfer_fee = coalesce($4, transfer_fee),
           failure_reason = case when $2 = 'failed' then 'Flutterwave reported transfer failure.' else failure_reason end,
           paid_at = case when $2 = 'paid' then coalesce(paid_at, now()) else paid_at end
       where id = $1 and status not in ('paid', 'failed')
       returning id, status
     ),
     earnings as (
       update instructor_earnings
       set status = case when (select status from changed) = 'paid' then 'paid' else 'pending' end,
           payout_id = case when (select status from changed) = 'failed' then null else payout_id end
       where payout_id in (select id from changed)
         and (select status from changed) in ('paid', 'failed')
       returning id
     )
     select id from changed`,
    [payoutId, nextStatus, providerStatus, transferData.fee ?? null],
  ));
  const latest = await asActor(service, () => sql<{ status: string }>("select status from instructor_payouts where id = $1", [payoutId]));
  await recordAudit(admin.name, "Checked instructor payout", payout.transfer_reference);
  return latest[0]?.status.toUpperCase() ?? providerStatus;
}

export async function applyFlutterwaveTransferEvent(event: { event?: string; data?: { id?: number | string; status?: string; reference?: string } }) {
  if (event.event !== "transfer.completed" || !event.data?.id) return false;
  const rows = await asActor(service, () => sql<{ id: string; transfer_reference: string }>("select id, transfer_reference from instructor_payouts where transfer_id = $1 or transfer_reference = $2", [String(event.data?.id), event.data?.reference ?? ""]));
  const payout = rows[0];
  if (!payout) return false;
  // Treat the webhook as a notification, not the source of truth. Confirm
  // the transfer directly with Flutterwave before changing the earnings ledger.
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) throw new Error("Flutterwave is not configured.");
  const response = await fetch(`https://api.flutterwave.com/v3/transfers/${encodeURIComponent(String(event.data.id))}`, {
    headers: { Authorization: `Bearer ${secret}` },
  });
  const body = await response.json() as { status?: string; message?: string; data?: { id?: number | string; reference?: string; status?: string } };
  const transferData = body.data;
  if (!response.ok || body.status !== "success" || !transferData?.status) {
    throw new Error(body.message || "Flutterwave could not verify the transfer notification.");
  }
  if (transferData.id != null && String(transferData.id) !== String(event.data.id)) return false;
  const providerReference = String(transferData.reference ?? event.data.reference ?? "");
  if (providerReference !== payout.transfer_reference) return false;
  const status = String(transferData.status).toUpperCase();
  if (status !== "SUCCESSFUL" && status !== "FAILED") return true;
  const nextStatus = status === "SUCCESSFUL" ? "paid" : "failed";
  // A terminal payout cannot be downgraded by a delayed or duplicate webhook.
  // Update the ledger in the same statement as the payout state transition.
  const changed = await asActor(service, () => sql<{ id: string }>(
    `with changed as (
       update instructor_payouts
       set status = $2, provider_status = $3,
           failure_reason = case when $2 = 'failed' then 'Flutterwave reported transfer failure.' else failure_reason end,
           paid_at = case when $2 = 'paid' then coalesce(paid_at, now()) else paid_at end
       where id = $1 and status not in ('paid', 'failed')
       returning id, status
     ),
     earnings as (
       update instructor_earnings
       set status = case when (select status from changed) = 'paid' then 'paid' else 'pending' end,
           payout_id = case when (select status from changed) = 'failed' then null else payout_id end
       where payout_id in (select id from changed)
       returning id
     )
     select id from changed`,
    [payout.id, nextStatus, status],
  ));
  if (!changed.length) {
    const latest = await asActor(service, () => sql<{ status: string }>("select status from instructor_payouts where id = $1", [payout.id]));
    if (latest[0]?.status !== "paid" && latest[0]?.status !== "failed") {
      throw new Error("Flutterwave confirmed a final transfer state, but the payout ledger was not updated.");
    }
  }
  return true;
}


export async function rejectInstructorEarnings(actorId: string, instructorId: string, reason: string) {
  const admin = await requireAdmin(actorId);
  const note = reason.trim();
  if (note.length < 5) throw new Error("Enter a clear reason of at least 5 characters.");
  const rows = await asActor(service, () => sql<{ id: string }>(
    "update instructor_earnings set status = 'rejected', rejection_reason = $2 where instructor_id = $1 and status = 'pending' and payout_id is null and eligible_on <= now() and exists (select 1 from payments p where p.id = instructor_earnings.payment_id and p.status = 'paid' and p.mode = 'flutterwave') returning id",
    [instructorId, note],
  ));
  if (!rows.length) throw new Error("There is no eligible instructor balance to reject.");
  await recordAudit(admin.name, "Rejected instructor earnings", instructorId + ": " + note);
  return rows.length;
}

export async function manuallyReconcileInstructorPayout(actorId: string, payoutId: string, outcome: "paid" | "failed", reason: string) {
  const admin = await requireAdmin(actorId);
  const note = reason.trim();
  if (note.length < 10) throw new Error("Enter a reconciliation note of at least 10 characters.");
  const rows = await asActor(service, () => sql<{ id: string; transfer_reference: string; status: string }>("select id, transfer_reference, status from instructor_payouts where id = $1", [payoutId]));
  const payout = rows[0];
  if (!payout || payout.status !== "needs_review") throw new Error("Only a payout awaiting manual review can be reconciled this way.");
  const changed = await asActor(service, () => sql<{ id: string }>(
    `with updated as (
       update instructor_payouts
       set status = $2, provider_status = $3, admin_note = $4,
           failure_reason = case when $2 = 'failed' then $4 else '' end,
           paid_at = case when $2 = 'paid' then coalesce(paid_at, now()) else paid_at end
       where id = $1 and status = 'needs_review'
       returning id
     ),
     earnings as (
       update instructor_earnings
       set status = case when $2 = 'paid' then 'paid' else 'pending' end,
           payout_id = case when $2 = 'failed' then null else payout_id end
       where payout_id in (select id from updated)
       returning id
     )
     select id from updated`,
    [payoutId, outcome, outcome === "paid" ? "MANUALLY_CONFIRMED_SUCCESS" : "MANUALLY_CONFIRMED_FAILURE", note],
  ));
  if (!changed.length) throw new Error("The payout changed before reconciliation could be saved.");
  await recordAudit(admin.name, outcome === "paid" ? "Manually confirmed instructor payout" : "Manually confirmed failed instructor payout", payout.transfer_reference + ": " + note);
  return outcome;
}

export async function listFlutterwaveBanks(): Promise<Array<{ id: string; code: string; name: string; hasBranches: boolean }>> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret) return [];
  const response = await fetch("https://api.flutterwave.com/v3/banks/NG", { headers: { Authorization: "Bearer " + secret } });
  const body = await response.json() as { status?: string; data?: Array<{ id?: number | string; code?: string; name?: string; has_branches?: boolean }> };
  if (!response.ok || body.status !== "success" || !Array.isArray(body.data)) return [];
  return body.data
    .filter((bank) => Boolean(bank.id && bank.code && bank.name))
    .map((bank) => ({ id: String(bank.id), code: String(bank.code), name: String(bank.name), hasBranches: Boolean(bank.has_branches) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export async function listFlutterwaveBranches(bankId: string): Promise<Array<{ code: string; name: string }>> {
  const secret = process.env.FLW_SECRET_KEY?.trim() ?? "";
  if (!secret || !/^\d+$/.test(bankId)) return [];
  const url = "https://api.flutterwave.com/v3/banks/" + encodeURIComponent(bankId) + "/branches";
  const response = await fetch(url, { headers: { Authorization: "Bearer " + secret } });
  const body = await response.json() as { status?: string; data?: Array<{ branch_code?: string; branch_name?: string }> };
  if (!response.ok || body.status !== "success" || !Array.isArray(body.data)) return [];
  return body.data
    .filter((branch) => Boolean(branch.branch_code && branch.branch_name))
    .map((branch) => ({ code: String(branch.branch_code), name: String(branch.branch_name) }))
    .sort((a, b) => a.name.localeCompare(b.name));
}
