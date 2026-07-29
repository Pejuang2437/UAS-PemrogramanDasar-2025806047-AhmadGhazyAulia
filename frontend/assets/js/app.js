const API = '/api';

const state = {
  gadgets: [],
  filterStatus: 'semua',
  search: '',
  editingId: null,
  repairGadgetId: null,
  selectedPhotoFile: null,
  removePhoto: false,
};

const el = (id) => document.getElementById(id);

function formatRupiah(n) {
  if (n === null || n === undefined || isNaN(n)) return '—';
  return 'Rp ' + Number(n).toLocaleString('id-ID');
}

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
}

function showToast(msg) {
  const t = el('toast');
  t.textContent = msg;
  t.classList.remove('hidden');
  clearTimeout(showToast._timer);
  showToast._timer = setTimeout(() => t.classList.add('hidden'), 2600);
}

/* ============ TABS ============ */
function switchTab(tab) {
  document.querySelectorAll('.tab-btn').forEach(b => b.classList.toggle('active', b.dataset.tab === tab));
  document.querySelectorAll('.tab-panel').forEach(p => p.classList.toggle('hidden', p.id !== 'panel-' + tab));
  if (tab === 'cashflow') loadCashflow();
}

/* ============ LOAD DATA ============ */
async function loadGadgets() {
  try {
    const res = await fetch(`${API}/gadgets`);
    if (!res.ok) throw new Error('Gagal memuat data');
    state.gadgets = await res.json();
    renderLedgerStrip();
    renderGrid();
  } catch (err) {
    el('grid').innerHTML = `<div class="empty-state">Tidak bisa terhubung ke server/database.<br>Cek file .env &amp; pastikan server Node.js (npm start) serta MySQL aktif.</div>`;
    console.error(err);
  }
}

function renderLedgerStrip() {
  const list = state.gadgets;
  const ready = list.filter(g => g.status === 'ready').length;
  const perbaikan = list.filter(g => g.status === 'perbaikan').length;
  const terjual = list.filter(g => g.status === 'terjual').length;
  const capital = list.filter(g => g.status !== 'terjual')
    .reduce((sum, g) => sum + Number(g.purchase_price) + Number(g.total_repair || 0), 0);
  const netProfit = list.filter(g => g.status === 'terjual')
    .reduce((sum, g) => sum + Number(g.net_profit || 0), 0);

  el('ledger-strip').innerHTML = `
    <div class="ledger-cell">
      <div class="l-label">Total Barang</div>
      <div class="l-value tabular">${list.length}</div>
    </div>
    <div class="ledger-cell">
      <div class="l-label">Ready</div>
      <div class="l-value tabular amber">${ready}</div>
    </div>
    <div class="ledger-cell">
      <div class="l-label">Diperbaiki</div>
      <div class="l-value tabular" style="color:var(--rust);">${perbaikan}</div>
    </div>
    <div class="ledger-cell">
      <div class="l-label">Terjual</div>
      <div class="l-value tabular pos">${terjual}</div>
    </div>
    <div class="ledger-cell">
      <div class="l-label">Modal Tertanam</div>
      <div class="l-value tabular">${formatRupiah(capital)}</div>
    </div>
    <div class="ledger-cell">
      <div class="l-label">Untung Bersih</div>
      <div class="l-value tabular ${netProfit >= 0 ? 'pos' : 'neg'}">${formatRupiah(netProfit)}</div>
    </div>
  `;
}

function statusLabel(s) {
  return {
    ready: 'Ready',
    perbaikan: 'Diperbaiki',
    terjual: 'Terjual',
    ditahan: 'Ditahan',
  }[s] || s;
}

function renderGrid() {
  let list = state.gadgets;
  if (state.filterStatus !== 'semua') list = list.filter(g => g.status === state.filterStatus);
  if (state.search.trim()) {
    const q = state.search.toLowerCase();
    list = list.filter(g => g.name.toLowerCase().includes(q) || (g.brand || '').toLowerCase().includes(q) || (g.category || '').toLowerCase().includes(q));
  }

  el('count-pill').textContent = `${list.length} item`;

  if (list.length === 0) {
    el('grid').innerHTML = `<div class="empty-state">Belum ada gadget yang cocok.<br>Klik "+ Tambah Gadget" untuk mulai mencatat.</div>`;
    return;
  }

  el('grid').innerHTML = list.map(g => {
    const purchase = Number(g.purchase_price);
    const repair = Number(g.total_repair || 0);
    const selling = g.selling_price !== null ? Number(g.selling_price) : null;
    const profit = g.net_profit !== null ? Number(g.net_profit) : null;

    // cost-stack bar: proporsi beli / servis / untung (atau kerugian) dari total nilai jual
    let bar = '';
    if (selling !== null && selling > 0) {
      const pPct = Math.max(0, Math.min(100, (purchase / selling) * 100));
      const rPct = Math.max(0, Math.min(100 - pPct, (repair / selling) * 100));
      const profPct = Math.max(0, 100 - pPct - rPct);
      bar = `
        <div class="stack-bar">
          <div class="stack-seg-purchase" style="width:${pPct}%"></div>
          <div class="stack-seg-repair" style="width:${rPct}%"></div>
          <div class="${profit >= 0 ? 'stack-seg-profit' : 'stack-seg-loss'}" style="width:${profPct}%"></div>
        </div>`;
    } else {
      const total = purchase + repair || 1;
      bar = `
        <div class="stack-bar">
          <div class="stack-seg-purchase" style="width:${(purchase/total)*100}%"></div>
          <div class="stack-seg-repair" style="width:${(repair/total)*100}%"></div>
        </div>`;
    }

    return `
    <div class="gadget-card">
      <div class="card-photo">
        ${g.photo ? `<img src="/uploads/${g.photo}" alt="${escapeHtml(g.name)}">` : `<span class="no-photo">Tidak ada foto</span>`}
      </div>
      <div class="card-top">
        <div>
          <h3>${escapeHtml(g.name)}</h3>
          <div class="card-meta">${escapeHtml(g.category)}${g.brand ? ' · ' + escapeHtml(g.brand) : ''} · dibeli ${formatDate(g.purchase_date)}</div>
        </div>
        <span class="status-badge status-${g.status}">${statusLabel(g.status)}</span>
      </div>

      <div class="price-rows">
        <div class="price-row"><span>Harga beli</span><b>${formatRupiah(purchase)}</b></div>
        <div class="price-row"><span>Total perbaikan</span><b>${formatRupiah(repair)}</b></div>
        <div class="price-row"><span>Harga jual</span><b>${selling !== null ? formatRupiah(selling) : '—'}</b></div>
        <div class="price-row"><span>Keuntungan bersih</span><b style="color:${profit === null ? 'inherit' : (profit >= 0 ? 'var(--teal)' : 'var(--rust)')}">${profit !== null ? formatRupiah(profit) : '—'}</b></div>
      </div>

      ${bar}
      <div class="stack-legend">
        <span class="leg-purchase">Beli</span>
        <span class="leg-repair">Servis</span>
        ${selling !== null ? '<span class="leg-profit">Untung</span>' : ''}
      </div>

      <div class="card-actions">
        <button class="btn btn-ghost btn-sm" onclick="openRepairModal(${g.id})">Perbaikan</button>
        <button class="btn btn-ghost btn-sm" onclick="openEditModal(${g.id})">Edit</button>
        <button class="btn btn-danger btn-sm" onclick="deleteGadget(${g.id})">Hapus</button>
      </div>
    </div>`;
  }).join('');
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str ?? '';
  return d.innerHTML;
}

/* ============ CASHFLOW ============ */
async function loadCashflow() {
  try {
    const res = await fetch(`${API}/cashflow`);
    const data = await res.json();
    const s = data.summary;

    el('cashflow-summary').innerHTML = `
      <div class="cf-box"><div class="l-label">Total Pembelian</div><div class="l-value neg">${formatRupiah(s.total_purchase)}</div></div>
      <div class="cf-box"><div class="l-label">Total Perbaikan</div><div class="l-value neg">${formatRupiah(s.total_repair)}</div></div>
      <div class="cf-box"><div class="l-label">Total Penjualan</div><div class="l-value pos">${formatRupiah(s.total_sales)}</div></div>
      <div class="cf-box"><div class="l-label">Untung Bersih (${s.sold_count} terjual)</div><div class="l-value ${s.net_profit >= 0 ? 'pos' : 'neg'}">${formatRupiah(s.net_profit)}</div></div>
    `;

    const rows = data.transactions.map(t => `
      <tr>
        <td>${formatDate(t.date)}</td>
        <td><span class="type-tag type-${t.type}">${t.type}</span></td>
        <td>${escapeHtml(t.label)}</td>
        <td class="amt ${t.amount >= 0 ? 'in' : 'out'}">${t.amount >= 0 ? '+' : '-'} ${formatRupiah(Math.abs(t.amount))}</td>
      </tr>
    `).join('');

    el('ledger-table-body').innerHTML = rows || `<tr><td colspan="4" style="text-align:center;color:var(--text-faint);padding:30px;">Belum ada transaksi</td></tr>`;
  } catch (err) {
    console.error(err);
    showToast('Gagal memuat data cashflow');
  }
}

/* ============ ADD / EDIT MODAL ============ */
function openAddModal() {
  state.editingId = null;
  state.selectedPhotoFile = null;
  state.removePhoto = false;
  el('modal-title').textContent = 'Tambah Gadget';
  el('gadget-form').reset();
  el('f-status').value = 'ready';
  el('f-purchase-date').value = new Date().toISOString().slice(0, 10);
  resetPhotoUI();
  el('gadget-modal').classList.remove('hidden');
}

function openEditModal(id) {
  const g = state.gadgets.find(x => x.id === id);
  if (!g) return;
  state.editingId = id;
  state.selectedPhotoFile = null;
  state.removePhoto = false;
  el('modal-title').textContent = 'Edit Gadget';
  el('f-name').value = g.name;
  el('f-category').value = g.category;
  el('f-brand').value = g.brand || '';
  el('f-condition').value = g.condition_status;
  el('f-purchase-price').value = g.purchase_price;
  el('f-selling-price').value = g.selling_price || '';
  el('f-status').value = g.status;
  el('f-purchase-date').value = g.purchase_date;
  el('f-sold-date').value = g.sold_date || '';
  el('f-notes').value = g.notes || '';
  resetPhotoUI();
  if (g.photo) showPhotoPreview(`/uploads/${g.photo}`);
  el('gadget-modal').classList.remove('hidden');
}

function closeGadgetModal() {
  el('gadget-modal').classList.add('hidden');
}

/* ---- Foto: preview & pilih file ---- */
function resetPhotoUI() {
  el('f-photo').value = '';
  el('photo-preview').classList.add('hidden');
  el('photo-preview').src = '';
  el('photo-placeholder').classList.remove('hidden');
  el('btn-remove-photo').classList.add('hidden');
}

function showPhotoPreview(src) {
  el('photo-preview').src = src;
  el('photo-preview').classList.remove('hidden');
  el('photo-placeholder').classList.add('hidden');
  el('btn-remove-photo').classList.remove('hidden');
}

function handlePhotoSelect(ev) {
  const file = ev.target.files[0];
  if (!file) return;
  state.selectedPhotoFile = file;
  state.removePhoto = false;
  const reader = new FileReader();
  reader.onload = (e) => showPhotoPreview(e.target.result);
  reader.readAsDataURL(file);
}

function handleRemovePhoto() {
  state.selectedPhotoFile = null;
  state.removePhoto = true;
  resetPhotoUI();
}

async function submitGadgetForm(ev) {
  ev.preventDefault();
  const payload = {
    name: el('f-name').value.trim(),
    category: el('f-category').value.trim() || 'Lainnya',
    brand: el('f-brand').value.trim(),
    condition_status: el('f-condition').value,
    purchase_price: parseFloat(el('f-purchase-price').value || 0),
    selling_price: el('f-selling-price').value ? parseFloat(el('f-selling-price').value) : null,
    status: el('f-status').value,
    purchase_date: el('f-purchase-date').value,
    sold_date: el('f-sold-date').value || null,
    notes: el('f-notes').value.trim(),
  };

  try {
    const url = state.editingId ? `${API}/gadgets/${state.editingId}` : `${API}/gadgets`;
    const method = state.editingId ? 'PUT' : 'POST';
    const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error || 'Gagal menyimpan');

    const gadgetId = state.editingId || result.id;

    if (state.selectedPhotoFile) {
      const fd = new FormData();
      fd.append('photo', state.selectedPhotoFile);
      const photoRes = await fetch(`${API}/gadgets/${gadgetId}/photo`, { method: 'POST', body: fd });
      const photoResult = await photoRes.json();
      if (!photoRes.ok) throw new Error(photoResult.error || 'Gagal mengunggah foto');
    } else if (state.removePhoto && state.editingId) {
      await fetch(`${API}/gadgets/${gadgetId}/photo`, { method: 'DELETE' });
    }

    showToast(result.message || 'Tersimpan');
    closeGadgetModal();
    loadGadgets();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteGadget(id) {
  if (!confirm('Hapus gadget ini beserta riwayat perbaikannya?')) return;
  try {
    const res = await fetch(`${API}/gadgets/${id}`, { method: 'DELETE' });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    showToast(result.message);
    loadGadgets();
  } catch (err) {
    showToast(err.message);
  }
}

/* ============ REPAIR MODAL ============ */
async function openRepairModal(gadgetId) {
  state.repairGadgetId = gadgetId;
  el('repair-modal').classList.remove('hidden');
  el('r-date').value = new Date().toISOString().slice(0, 10);
  await refreshRepairModal();
}

async function refreshRepairModal() {
  const res = await fetch(`${API}/gadgets/${state.repairGadgetId}`);
  const g = await res.json();
  el('repair-modal-title').textContent = `Perbaikan — ${g.name}`;
  el('repair-total').textContent = formatRupiah(g.total_repair || 0);

  el('repair-list').innerHTML = (g.repairs || []).map(r => `
    <div class="repair-row">
      <div class="r-info">
        <span>${escapeHtml(r.description)}</span>
        <span style="color:var(--text-faint);font-size:11px;">${formatDate(r.repair_date)}</span>
      </div>
      <div style="display:flex;align-items:center;gap:10px;">
        <span class="r-cost tabular">${formatRupiah(r.cost)}</span>
        <button class="btn btn-danger btn-sm" onclick="deleteRepair(${r.id})">✕</button>
      </div>
    </div>
  `).join('') || `<div style="color:var(--text-faint);font-size:13px;">Belum ada catatan perbaikan.</div>`;
}

function closeRepairModal() {
  el('repair-modal').classList.add('hidden');
  loadGadgets();
}

async function addRepair(ev) {
  ev.preventDefault();
  const payload = {
    gadget_id: state.repairGadgetId,
    description: el('r-desc').value.trim(),
    cost: parseFloat(el('r-cost').value || 0),
    repair_date: el('r-date').value || new Date().toISOString().slice(0, 10),
  };
  if (!payload.description) return;
  try {
    const res = await fetch(`${API}/repairs`, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const result = await res.json();
    if (!res.ok) throw new Error(result.error);
    el('repair-form').reset();
    await refreshRepairModal();
  } catch (err) {
    showToast(err.message);
  }
}

async function deleteRepair(id) {
  await fetch(`${API}/repairs/${id}`, { method: 'DELETE' });
  await refreshRepairModal();
}

/* ============ TEMA GELAP / TERANG ============ */
function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme') || 'dark';
  const next = current === 'light' ? 'dark' : 'light';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('theme', next);
}

/* ============ INIT ============ */
document.addEventListener('DOMContentLoaded', () => {
  loadGadgets();

  document.querySelectorAll('.tab-btn').forEach(btn => {
    btn.addEventListener('click', () => switchTab(btn.dataset.tab));
  });

  el('theme-toggle').addEventListener('click', toggleTheme);

  el('btn-add-gadget').addEventListener('click', openAddModal);
  el('gadget-form').addEventListener('submit', submitGadgetForm);
  el('btn-cancel-modal').addEventListener('click', closeGadgetModal);
  el('btn-choose-photo').addEventListener('click', () => el('f-photo').click());
  el('f-photo').addEventListener('change', handlePhotoSelect);
  el('btn-remove-photo').addEventListener('click', handleRemovePhoto);

  el('repair-form').addEventListener('submit', addRepair);
  el('btn-close-repair').addEventListener('click', closeRepairModal);

  el('filter-status').addEventListener('change', (e) => { state.filterStatus = e.target.value; renderGrid(); });
  el('search-input').addEventListener('input', (e) => { state.search = e.target.value; renderGrid(); });
});
