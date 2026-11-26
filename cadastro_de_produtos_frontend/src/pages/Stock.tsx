import { Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { apiPost } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { useProducts } from '../contexts/ProductContext';
import { errorMessage, money } from '../lib/format';
import type { Product } from '../types/product';
import type { StockMovementType } from '../types/sales';

const LOW_STOCK = 10;

type Filter = 'ALL' | 'OUT' | 'LOW';

const stockBadge = (stock: number) =>
  stock <= 0 ? { label: 'Em falta', style: 'bg-rose-100 text-rose-700' }
    : stock < LOW_STOCK ? { label: 'Baixo', style: 'bg-amber-100 text-amber-800' }
      : { label: 'OK', style: 'bg-emerald-100 text-emerald-700' };

function StockRow({ product }: { product: Product }) {
  const { fetchProducts } = useProducts();
  const [type, setType] = useState<StockMovementType>('ENTRADA');
  const [qty, setQty] = useState('');
  const [busy, setBusy] = useState(false);
  const badge = stockBadge(product.stock);

  const apply = async () => {
    const quantidade = Number(qty);
    if (!Number.isInteger(quantidade) || quantidade < 0 || (type !== 'AJUSTE' && quantidade === 0)) {
      return toast.error('Informe uma quantidade válida.');
    }
    setBusy(true);
    try {
      await apiPost<Product>(`/products/${product.id}/estoque`, { tipo: type, quantidade });
      toast.success(`Estoque de ${product.name} atualizado.`);
      setQty('');
      await fetchProducts();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível movimentar o estoque.'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <tr className="border-b last:border-0">
      <td className="px-5 py-4"><p className="font-semibold">{product.name}</p><p className="text-xs text-slate-500">#{product.numero} · {product.category}</p></td>
      <td className="px-5 py-4 text-right tabular-nums">{money(product.price)}</td>
      <td className="px-5 py-4 text-right text-lg font-bold tabular-nums">{product.stock}</td>
      <td className="px-5 py-4"><span className={`rounded-full px-3 py-1 text-xs font-bold ${badge.style}`}>{badge.label}</span></td>
      <td className="px-5 py-4">
        <div className="flex items-center justify-end gap-2">
          <select value={type} onChange={(e) => setType(e.target.value as StockMovementType)} className="h-9 rounded-md border px-2 text-sm" aria-label="Tipo de movimentação">
            <option value="ENTRADA">Entrada (+)</option>
            <option value="SAIDA">Saída (−)</option>
            <option value="AJUSTE">Ajustar para</option>
          </select>
          <input type="number" min={0} value={qty} onChange={(e) => setQty(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && apply()} placeholder="Qtd." className="h-9 w-20 rounded-md border px-2 text-right text-sm" aria-label={`Quantidade para ${product.name}`} />
          <Button size="sm" disabled={busy || qty === ''} onClick={apply}>Aplicar</Button>
        </div>
      </td>
    </tr>
  );
}

export function Stock() {
  const { products, fetchProducts } = useProducts();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<Filter>('ALL');

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  const out = products.filter((p) => p.stock <= 0).length;
  const low = products.filter((p) => p.stock > 0 && p.stock < LOW_STOCK).length;

  const visible = products
    .filter((p) => filter === 'ALL' || (filter === 'OUT' ? p.stock <= 0 : p.stock > 0 && p.stock < LOW_STOCK))
    .filter((p) => !search || p.name.toLowerCase().includes(search.toLowerCase()) || String(p.numero).includes(search))
    .sort((a, b) => a.stock - b.stock);

  const tabs: { key: Filter; label: string }[] = [
    { key: 'ALL', label: `Todos (${products.length})` },
    { key: 'OUT', label: `Em falta (${out})` },
    { key: 'LOW', label: `Estoque baixo (${low})` },
  ];

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader title="Controle de estoque" subtitle="Registre entradas, saídas e ajustes de inventário" />
      <main className="mx-auto max-w-[1440px] px-5 pb-10 sm:px-8">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
          <div className="flex gap-2">
            {tabs.map((tab) => (
              <button key={tab.key} onClick={() => setFilter(tab.key)} className={`rounded-full px-4 py-2 text-sm font-semibold ${filter === tab.key ? 'bg-slate-950 text-white' : 'bg-white text-slate-600 ring-1 ring-slate-200'}`}>{tab.label}</button>
            ))}
          </div>
          <label className="relative w-full sm:w-72">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar produto" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3" />
          </label>
        </div>
        <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left text-sm">
            <thead className="border-b bg-slate-50 text-slate-500"><tr><th className="px-5 py-3">Produto</th><th className="px-5 py-3 text-right">Preço</th><th className="px-5 py-3 text-right">Estoque</th><th className="px-5 py-3">Situação</th><th className="px-5 py-3 text-right">Movimentar</th></tr></thead>
            <tbody>
              {visible.map((product) => <StockRow key={product.id} product={product} />)}
              {visible.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Nenhum produto nesta lista.</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
