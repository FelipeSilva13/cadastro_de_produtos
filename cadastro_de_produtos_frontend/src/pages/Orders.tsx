import { Eye, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/ui/button';
import { STATUS_COLOR, STATUS_FLOW, STATUS_LABEL, formatDate, isSale, money, orderCode } from '../lib/format';
import type { Customer, Order, OrderStatus } from '../types/sales';

const ALL_STATUSES: OrderStatus[] = [...STATUS_FLOW, 'CANCELADO'];

export function Orders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState<Order[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [status, setStatus] = useState<'ALL' | OrderStatus>('ALL');
  const [customer, setCustomer] = useState('ALL');
  const [start, setStart] = useState('');
  const [end, setEnd] = useState('');
  const [search, setSearch] = useState('');

  useEffect(() => {
    Promise.all([apiGet<Order[]>('/pedidos'), apiGet<Customer[]>('/clientes')])
      .then(([data, clientData]) => { setOrders(data); setCustomers(clientData); })
      .catch(() => toast.error('Não foi possível carregar os pedidos.'));
  }, []);

  const filtered = useMemo(() => orders.filter((order) => {
    const term = search.toLowerCase();
    return (status === 'ALL' || order.status === status)
      && (customer === 'ALL' || order.clienteId === Number(customer))
      && (!start || order.dataPedido >= start)
      && (!end || order.dataPedido <= end)
      && (!term || orderCode(order.id).toLowerCase().includes(term) || order.clienteNome.toLowerCase().includes(term));
  }), [orders, status, customer, start, end, search]);

  const count = (value: OrderStatus) => orders.filter((order) => order.status === value).length;

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader title="Pedidos" subtitle={`${orders.length} pedidos no total`} actionButton={<Button asChild className="bg-slate-950"><Link to="/pedidos/novo">＋ Novo pedido</Link></Button>} />
      <main className="mx-auto max-w-[1440px] px-5 pb-10 sm:px-8">
        <section className="mb-6 grid gap-4 sm:grid-cols-3 lg:grid-cols-5">
          {ALL_STATUSES.map((key) => (
            <button key={key} onClick={() => setStatus(status === key ? 'ALL' : key)} className={`rounded-2xl border bg-white p-4 text-left ${status === key ? 'border-slate-950 ring-1 ring-slate-950' : 'border-slate-200'}`}>
              <p className="text-3xl font-extrabold tabular-nums">{count(key)}</p>
              <span className={`mt-2 inline-block rounded-full px-3 py-1 text-sm font-semibold ${STATUS_COLOR[key]}`}>{STATUS_LABEL[key]}</span>
            </button>
          ))}
        </section>

        <section className="mb-6 grid gap-3 rounded-2xl border border-slate-200 bg-white p-5 md:grid-cols-4">
          <label className="relative md:col-span-2">
            <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por número ou cliente..." className="h-10 w-full rounded-md bg-slate-100 pl-9 pr-3" />
          </label>
          <select value={status} onChange={(e) => setStatus(e.target.value as 'ALL' | OrderStatus)} className="h-10 rounded-md border px-3">
            <option value="ALL">Todos os status</option>
            {ALL_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
          </select>
          <select value={customer} onChange={(e) => setCustomer(e.target.value)} className="h-10 rounded-md border px-3">
            <option value="ALL">Todos os clientes</option>
            {customers.map((item) => <option key={item.id} value={item.id}>{item.nome}</option>)}
          </select>
          <label className="text-sm text-slate-500">De<input value={start} onChange={(e) => setStart(e.target.value)} type="date" className="ml-2 h-10 rounded-md border px-3 text-slate-950" /></label>
          <label className="text-sm text-slate-500">Até<input value={end} onChange={(e) => setEnd(e.target.value)} type="date" className="ml-2 h-10 rounded-md border px-3 text-slate-950" /></label>
        </section>

        <section className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-sm">
          <table className="w-full text-left">
            <thead className="border-b bg-slate-50 text-sm text-slate-500"><tr><th className="p-5">Pedido</th><th className="p-5">Cliente</th><th className="p-5">Data</th><th className="p-5">Itens</th><th className="p-5">Status</th><th className="p-5 text-right">Total</th><th className="p-5" /></tr></thead>
            <tbody>
              {filtered.map((order) => (
                <tr key={order.id} onClick={() => navigate(`/pedidos/${order.id}`)} className="cursor-pointer border-b last:border-0 hover:bg-slate-50">
                  <td className="p-5 font-mono font-semibold">{orderCode(order.id)}</td>
                  <td className="p-5">{order.clienteNome}</td>
                  <td className="p-5 text-slate-500">{formatDate(order.dataPedido)}</td>
                  <td className="p-5 text-slate-500 tabular-nums">{order.itens.reduce((sum, item) => sum + item.quantidade, 0)}</td>
                  <td className="p-5"><StatusBadge status={order.status} /></td>
                  <td className="p-5 text-right font-bold tabular-nums">{money(order.total)}</td>
                  <td className="p-5 text-right"><Button asChild size="icon" variant="ghost" aria-label="Detalhes"><Link to={`/pedidos/${order.id}`} onClick={(e) => e.stopPropagation()}><Eye className="h-4 w-4" /></Link></Button></td>
                </tr>
              ))}
              {filtered.length === 0 && <tr><td colSpan={7} className="p-8 text-center text-slate-500">Nenhum pedido encontrado.</td></tr>}
            </tbody>
          </table>
          <p className="border-t p-4 text-right text-slate-500">Vendido (pagos/enviados/entregues): <strong className="text-slate-950">{money(filtered.filter((o) => isSale(o.status)).reduce((sum, o) => sum + o.total, 0))}</strong></p>
        </section>
      </main>
    </div>
  );
}
