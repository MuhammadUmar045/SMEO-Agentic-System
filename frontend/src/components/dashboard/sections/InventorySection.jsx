import React, { useEffect, useState } from 'react';
import Reveal from '../ui/Reveal';
import Skeleton from '../ui/Skeleton';
import Card from '../ui/Card';
import { apiDelete, apiFetch, apiGet, apiPost } from '../../../lib/api';

function SeverityPill({ value }) {
  const v = (value || '').toLowerCase();
  const cls =
    v === 'high'
      ? 'border-danger/30 bg-danger/10 text-text'
      : v === 'medium'
        ? 'border-warning/30 bg-warning/10 text-text'
        : 'border-border/40 bg-surface/10 text-muted';

  return (
    <span className={`inline-flex items-center rounded-full border px-2 py-0.5 text-xs font-semibold ${cls}`}>
      {value || 'low'}
    </span>
  );
}

export default function InventorySection({ uiLoading }) {
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState(null);
  const [items, setItems] = useState([]);
  const [busy, setBusy] = useState(false);
  const [searchName, setSearchName] = useState('');
  const [editing, setEditing] = useState(null);
  const [form, setForm] = useState({
    name: '',
    category: '',
    price: '',
    cost_price: '',
    quantity: '',
    barcode: '',
    supplier: '',
  });

  const [editForm, setEditForm] = useState({
    name: '',
    category: '',
    price: '',
    cost_price: '',
    quantity: '',
    barcode: '',
    supplier: '',
  });

  const loadItems = async () => {
    const res = await apiGet('/inventory/');
    setItems(res?.inventory || []);
  };

  const resetCreateForm = () => {
    setForm({
      name: '',
      category: '',
      price: '',
      cost_price: '',
      quantity: '',
      barcode: '',
      supplier: '',
    });
  };

  const startEdit = (item) => {
    setEditing(item.uuid);
    setEditForm({
      name: item.name ?? '',
      category: item.category ?? '',
      price: String(item.price ?? ''),
      cost_price: String(item.cost_price ?? ''),
      quantity: String(item.quantity ?? ''),
      barcode: item.barcode ?? '',
      supplier: item.supplier ?? '',
    });
  };

  useEffect(() => {
    let mounted = true;

    const run = async () => {
      setLoading(true);
      setError('');
      try {
        const [alertsRes] = await Promise.all([apiGet('/inventory/alerts'), loadItems()]);
        if (!mounted) return;
        setData(alertsRes);
      } catch (e) {
        if (!mounted) return;
        setError(e?.message || 'Failed to load inventory data');
      } finally {
        if (mounted) setLoading(false);
      }
    };

    run();

    return () => {
      mounted = false;
    };
  }, []);

  const createItem = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await apiPost('/inventory/add', {
        name: form.name,
        category: form.category,
        price: Number(form.price),
        cost_price: Number(form.cost_price),
        quantity: Number(form.quantity),
        barcode: form.barcode || null,
        supplier: form.supplier || null,
      });
      resetCreateForm();
      await Promise.all([loadItems(), apiGet('/inventory/alerts').then(setData)]);
    } catch (e2) {
      setError(e2?.message || 'Failed to add inventory item');
    } finally {
      setBusy(false);
    }
  };

  const saveEdit = async (uuid) => {
    setBusy(true);
    setError('');
    try {
      await apiFetch(`/inventory/update/${uuid}`, {
        method: 'PUT',
        body: JSON.stringify({
          name: editForm.name,
          category: editForm.category,
          price: Number(editForm.price),
          cost_price: Number(editForm.cost_price),
          quantity: Number(editForm.quantity),
          barcode: editForm.barcode || null,
          supplier: editForm.supplier || null,
        }),
      });
      setEditing(null);
      await Promise.all([loadItems(), apiGet('/inventory/alerts').then(setData)]);
    } catch (e2) {
      setError(e2?.message || 'Failed to update item');
    } finally {
      setBusy(false);
    }
  };

  const removeItem = async (uuid) => {
    setBusy(true);
    setError('');
    try {
      await apiDelete(`/inventory/delete/${uuid}`);
      await Promise.all([loadItems(), apiGet('/inventory/alerts').then(setData)]);
    } catch (e2) {
      setError(e2?.message || 'Failed to delete item');
    } finally {
      setBusy(false);
    }
  };

  const runSearch = async () => {
    setBusy(true);
    setError('');
    try {
      if (!searchName.trim()) {
        await loadItems();
      } else {
        const res = await apiGet(`/inventory/search?name=${encodeURIComponent(searchName.trim())}`);
        setItems(res?.results || []);
      }
    } catch (e2) {
      setError(e2?.message || 'Search failed');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-6">
      <Reveal>
        <div>
          <div className="text-lg font-semibold text-text">Inventory Optimization</div>
          <div className="mt-1 text-sm text-muted">Low-stock alerts and AI-generated reorder recommendations.</div>
        </div>
      </Reveal>

      <Reveal>
        {uiLoading || loading ? (
          <Skeleton className="h-[220px]" />
        ) : error ? (
          <div className="rounded-xl border border-danger/30 bg-danger/10 p-4 text-sm text-text">{error}</div>
        ) : (
          <Card>
            <div className="flex items-end justify-between gap-3">
              <div>
                <div className="text-sm font-semibold text-text">Reorder Alerts</div>
                <div className="mt-1 text-sm text-muted">Items below reorder point.</div>
              </div>
              <div className="text-xs font-semibold text-primary2">{(data?.alerts || []).length} alerts</div>
            </div>

            <div className="mt-4 space-y-3">
              {(data?.alerts || []).length === 0 ? (
                <div className="rounded-xl border border-border bg-bg/40 p-4 text-sm text-muted">No alerts.</div>
              ) : (
                (data?.alerts || []).map((a) => (
                  <div key={a.sku} className="rounded-xl border border-border bg-bg/40 p-4">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-sm font-semibold text-text">{a.sku} — {a.name}</div>
                      <SeverityPill value={a.severity} />
                    </div>
                    <div className="mt-2 grid gap-2 text-sm text-muted sm:grid-cols-3">
                      <div>On hand: <span className="text-text font-semibold">{a.on_hand}</span></div>
                      <div>Reorder point: <span className="text-text font-semibold">{a.reorder_point}</span></div>
                      <div>Recommended reorder: <span className="text-text font-semibold">{a.recommended_reorder}</span></div>
                    </div>
                    {a.note ? <div className="mt-2 text-sm text-muted">{a.note}</div> : null}
                  </div>
                ))
              )}
            </div>
          </Card>
        )}
      </Reveal>

      {!uiLoading && !loading && !error && data?.summary ? (
        <Reveal>
          <div className="rounded-xl border border-border bg-surface p-5">
            <div className="text-sm font-semibold text-text">AI Summary</div>
            <div className="mt-2 text-sm text-muted">{data.summary}</div>
          </div>
        </Reveal>
      ) : null}

      <Reveal>
        <Card>
          <div className="text-sm font-semibold text-text">Inventory CRUD</div>
          <div className="mt-1 text-sm text-muted">Manage inventory items directly from the dashboard.</div>

          <form className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4" onSubmit={createItem}>
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" placeholder="Name" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} required />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" placeholder="Category" value={form.category} onChange={(e) => setForm((p) => ({ ...p, category: e.target.value }))} required />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" type="number" step="0.01" placeholder="Price" value={form.price} onChange={(e) => setForm((p) => ({ ...p, price: e.target.value }))} required />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" type="number" step="0.01" placeholder="Cost Price" value={form.cost_price} onChange={(e) => setForm((p) => ({ ...p, cost_price: e.target.value }))} required />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" type="number" placeholder="Quantity" value={form.quantity} onChange={(e) => setForm((p) => ({ ...p, quantity: e.target.value }))} required />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" placeholder="Barcode (optional)" value={form.barcode} onChange={(e) => setForm((p) => ({ ...p, barcode: e.target.value }))} />
            <input className="rounded-lg border border-border bg-bg px-3 py-2 text-sm" placeholder="Supplier (optional)" value={form.supplier} onChange={(e) => setForm((p) => ({ ...p, supplier: e.target.value }))} />
            <button className="rounded-lg bg-primary px-3 py-2 text-sm font-semibold text-white disabled:opacity-60" type="submit" disabled={busy}>Add Item</button>
          </form>

          <div className="mt-4 flex flex-wrap gap-2">
            <input className="min-w-[220px] flex-1 rounded-lg border border-border bg-bg px-3 py-2 text-sm" placeholder="Search by item name" value={searchName} onChange={(e) => setSearchName(e.target.value)} />
            <button className="rounded-lg border border-border px-3 py-2 text-sm font-semibold" type="button" onClick={runSearch} disabled={busy}>Search</button>
            <button className="rounded-lg border border-border px-3 py-2 text-sm font-semibold" type="button" onClick={loadItems} disabled={busy}>Reset</button>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead>
                <tr className="border-b border-border text-muted">
                  <th className="px-2 py-2">Name</th>
                  <th className="px-2 py-2">Category</th>
                  <th className="px-2 py-2">Price</th>
                  <th className="px-2 py-2">Cost</th>
                  <th className="px-2 py-2">Qty</th>
                  <th className="px-2 py-2">Barcode</th>
                  <th className="px-2 py-2">Supplier</th>
                  <th className="px-2 py-2">Actions</th>
                </tr>
              </thead>
              <tbody>
                {items.length === 0 ? (
                  <tr>
                    <td className="px-2 py-4 text-muted" colSpan={8}>No inventory items yet.</td>
                  </tr>
                ) : (
                  items.map((item) => (
                    <tr key={item.uuid} className="border-b border-border/50">
                      {editing === item.uuid ? (
                        <>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" value={editForm.name} onChange={(e) => setEditForm((p) => ({ ...p, name: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" value={editForm.category} onChange={(e) => setEditForm((p) => ({ ...p, category: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" type="number" step="0.01" value={editForm.price} onChange={(e) => setEditForm((p) => ({ ...p, price: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" type="number" step="0.01" value={editForm.cost_price} onChange={(e) => setEditForm((p) => ({ ...p, cost_price: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" type="number" value={editForm.quantity} onChange={(e) => setEditForm((p) => ({ ...p, quantity: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" value={editForm.barcode} onChange={(e) => setEditForm((p) => ({ ...p, barcode: e.target.value }))} /></td>
                          <td className="px-2 py-2"><input className="w-full rounded border border-border bg-bg px-2 py-1" value={editForm.supplier} onChange={(e) => setEditForm((p) => ({ ...p, supplier: e.target.value }))} /></td>
                          <td className="px-2 py-2">
                            <div className="flex gap-2">
                              <button className="rounded border border-border px-2 py-1" type="button" onClick={() => saveEdit(item.uuid)} disabled={busy}>Save</button>
                              <button className="rounded border border-border px-2 py-1" type="button" onClick={() => setEditing(null)} disabled={busy}>Cancel</button>
                            </div>
                          </td>
                        </>
                      ) : (
                        <>
                          <td className="px-2 py-2">{item.name}</td>
                          <td className="px-2 py-2">{item.category}</td>
                          <td className="px-2 py-2">{item.price}</td>
                          <td className="px-2 py-2">{item.cost_price}</td>
                          <td className="px-2 py-2">{item.quantity}</td>
                          <td className="px-2 py-2">{item.barcode || '-'}</td>
                          <td className="px-2 py-2">{item.supplier || '-'}</td>
                          <td className="px-2 py-2">
                            <div className="flex gap-2">
                              <button className="rounded border border-border px-2 py-1" type="button" onClick={() => startEdit(item)} disabled={busy}>Edit</button>
                              <button className="rounded border border-danger/40 px-2 py-1 text-danger" type="button" onClick={() => removeItem(item.uuid)} disabled={busy}>Delete</button>
                            </div>
                          </td>
                        </>
                      )}
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </Card>
      </Reveal>
    </div>
  );
}
