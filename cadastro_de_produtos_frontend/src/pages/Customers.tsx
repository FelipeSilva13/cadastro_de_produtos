import { Mail, MapPin, Phone, Search, Users } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { isSale, money } from '../lib/format';
import type { Customer, Order } from '../types/sales';

export function Customers() {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [orders, setOrders] = useState<Order[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.all([apiGet<Customer[]>('/clientes'), apiGet<Order[]>('/pedidos')])
      .then(([c, o]) => { setCustomers(c); setOrders(o); })
      .catch(() => toast.error('Não foi possível carregar os clientes.'))
      .finally(() => setLoading(false));
  }, []);

  const stats = useMemo(() => {
    const map = new Map<number, { pedidos: number; gasto: number }>();
    for (const order of orders) {
      const entry = map.get(order.clienteId) ?? { pedidos: 0, gasto: 0 };
      entry.pedidos += 1;
      if (isSale(order.status)) entry.gasto += order.total;
      map.set(order.clienteId, entry);
    }
    return map;
  }, [orders]);

  const filtered = customers.filter((c) => {
    const term = search.toLowerCase();
    return !term || c.nome.toLowerCase().includes(term) || c.email.toLowerCase().includes(term) || (c.telefone ?? '').includes(term);
  });

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader title="Clientes" subtitle={`${customers.length} clientes cadastrados`} actionButton={<Button asChild className="bg-slate-950"><Link to="/clientes/novo">＋ Novo cliente</Link></Button>} />
      <main className="mx-auto max-w-[1440px] px-5 pb-10 sm:px-8">
        <label className="relative mb-6 block max-w-md">
          <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
          <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome, e-mail ou telefone" className="h-10 w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3" />
        </label>

        {!loading && filtered.length === 0 && (
          <div className="rounded-2xl border border-slate-200 bg-white p-12 text-center">
            <Users className="mx-auto mb-3 h-12 w-12 text-slate-300" />
            <p className="text-slate-600">{search ? 'Nenhum cliente encontrado.' : 'Nenhum cliente cadastrado ainda.'}</p>
          </div>
        )}

        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((customer) => {
            const s = stats.get(customer.id) ?? { pedidos: 0, gasto: 0 };
            return (
              <Link key={customer.id} to={`/clientes/${customer.id}`} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm transition hover:border-slate-400">
                <h2 className="text-lg font-bold text-slate-950">{customer.nome}</h2>
                <div className="mt-3 space-y-1 text-sm text-slate-600">
                  <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{customer.email}</p>
                  {customer.telefone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{customer.telefone}</p>}
                  {customer.endereco && <p className="flex items-center gap-2"><MapPin className="h-4 w-4 shrink-0" /><span className="truncate">{customer.endereco}</span></p>}
                </div>
                <div className="mt-4 flex justify-between border-t pt-4 text-sm">
                  <span className="text-slate-500">{s.pedidos} {s.pedidos === 1 ? 'pedido' : 'pedidos'}</span>
                  <span className="font-semibold tabular-nums">{money(s.gasto)}</span>
                </div>
              </Link>
            );
          })}
        </div>
      </main>
    </div>
  );
}
