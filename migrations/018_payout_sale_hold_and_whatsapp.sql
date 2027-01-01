-- Instructor ledger eligibility is 7 days after the confirmed sale.
-- Also publish the approved 18+ WhatsApp community invite.

update instructor_earnings e
set eligible_on = coalesce(p.created_at, e.created_at) + interval '7 days'
from payments p
where e.payment_id = p.id
  and e.status = 'pending'
  and p.status = 'paid'
  and p.split_subaccount_id is null;

insert into settings (key, value)
values ('whatsapp_url', 'https://chat.whatsapp.com/GNdxr8alSaQLvp3H14ovNp')
on conflict (key) do update set value = excluded.value
where settings.value = ''
   or settings.value like 'https://www.whatsapp.com/%'
   or settings.value like 'https://chat.whatsapp.com/GNdxr8alSaQLvp3H14ovNp%';
