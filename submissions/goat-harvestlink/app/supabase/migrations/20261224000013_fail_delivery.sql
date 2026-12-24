-- Closes a confirmed sale of which nothing reached the buyer. The buyer's need opens again.
-- The harvest stays committed, because the goods are gone and must not be sold twice.
create function private.fail_delivery(p_match_id uuid, p_reason text)
returns void language plpgsql security definer set search_path = '' as $$
declare
  v_org uuid := private.require_org('agent'); v_m public.matches;
  v_reason text := nullif(trim(p_reason), '');
  v_to_buyer numeric; v_to_store numeric;
begin
  select * into v_m from public.matches where id = p_match_id for update;
  if not found or v_m.agent_org_id <> v_org then perform private.fail('NOT_FOUND'); end if;
  if v_m.status <> 'confirmed' then perform private.fail('MATCH_NOT_CONFIRMED'); end if;
  if v_reason is null then perform private.fail('REASON_REQUIRED'); end if;
  perform 1 from public.shipments where match_id = p_match_id for update;
  if exists (select 1 from public.shipments where match_id = p_match_id
             and status in ('pending','assigned','in_transit')) then
    perform private.fail('SHIPMENT_IN_PROGRESS');
  end if;
  -- Null when there was no such load. Goods lost on the way to the buyer count even if they
  -- had reached the store before. Without a load to the buyer, the store's loads decide.
  select sum(delivered_kg) filter (where leg <> 'farm_to_storage'),
         sum(delivered_kg) filter (where leg = 'farm_to_storage')
    into v_to_buyer, v_to_store
    from public.shipments where match_id = p_match_id and status = 'delivered';
  if coalesce(v_to_buyer, v_to_store) is distinct from 0 then
    perform private.fail('DELIVERY_NOT_FAILED');
  end if;
  update public.buyer_requirements set quantity_committed_kg = quantity_committed_kg - v_m.quantity_kg
    where id = v_m.requirement_id;
  update public.storage_allocations set status = 'cancelled', decided_at = now()
    where match_id = p_match_id and status = 'requested';
  update public.matches set status = 'delivery_failed', delivered_kg = 0 where id = p_match_id;
  perform private.log_match(p_match_id, 'delivery_failed', v_m.price_per_kg, v_m.quantity_kg, v_reason);
  perform private.audit('match.delivery_failed', 'match', p_match_id, jsonb_build_object('reason', v_reason));
  perform private.notify_org(v_m.buyer_org_id, 'match.delivery_failed', '{}', '/matches/' || p_match_id);
end $$;

create function public.fail_delivery(p_match_id uuid, p_reason text)
returns void language sql security invoker set search_path = '' as $$
  select private.fail_delivery(p_match_id, p_reason)
$$;

revoke execute on function private.fail_delivery(uuid, text), public.fail_delivery(uuid, text)
  from public, anon, authenticated;
grant execute on function private.fail_delivery(uuid, text), public.fail_delivery(uuid, text)
  to authenticated;
