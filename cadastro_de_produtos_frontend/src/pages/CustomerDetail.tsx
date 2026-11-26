import { ArrowLeft, Mail, MapPin, Pencil, Phone } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/ui/button';
import { formatDate, isSale, money, orderCode } from '../lib/format';
import type { Customer, Order } from '../types/sales';

const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

export function CustomerDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);

  useEffect(() => {
    Promise.all([apiGet<Customer>(`/clientes/${id}`), apiGet<Order[]>(`/pedidos?clienteId=${id}`)])
      .then(([c, o]) => { setCustomer(c); setOrders(o); })
      .catch(() => toast.error('Não foi possível carregar o cliente.'));
  }, [id]);

  if (!customer) return <div className="min-h-screen bg-[#f8fafc]"><PageHeader title="Carregando cliente..." /></div>;

  const sales = orders.filter((o) => isSale(o.status));
  const spent = sales.reduce((sum, o) => sum + o.total, 0);

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title={customer.nome}
        subtitle="Dados do cliente e histórico de pedidos"
        actionButton={<>
          <Button asChild variant="outline"><Link to={`/clientes/${customer.id}/editar`}><Pencil className="mr-2 h-4 w-4" />Editar</Link></Button>
          <Button asChild className="bg-slate-950"><Link to={`/pedidos/novo?cliente=${customer.id}`}>＋ Novo pedido</Link></Button>
        </>}
      />
      <main className="mx-auto max-w-[1100px] space-y-6 px-5 pb-10 sm:px-8">
        <Link to="/clientes" className="inline-flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"><ArrowLeft className="h-4 w-4" />Todos os clientes</Link>
        <div className="grid gap-6 md:grid-cols-[1fr_1fr_1fr]">
          <section className={`${card} space-y-2 text-sm text-slate-600 md:col-span-1`}>
            <p className="flex items-center gap-2"><Mail className="h-4 w-4" />{customer.email}</p>
            {customer.telefone && <p className="flex items-center gap-2"><Phone className="h-4 w-4" />{customer.telefone}</p>}
            {customer.endereco && <p className="flex items-start gap-2"><MapPin className="mt-0.5 h-4 w-4 shrink-0" />{customer.endereco}</p>}
          </section>
          <section className={card}><p className="text-sm text-slate-500">Pedidos</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{orders.length}</p></section>
          <section className={card}><p className="text-sm text-slate-500">Total comprado</p><p className="mt-1 text-3xl font-extrabold tabular-nums">{money(spent)}</p></section>
        </div>

        <section className={`${card} overflow-x-auto p-0`}>
          <h2 className="p-6 pb-3 font-bold">Histórico de pedidos</h2>
          <table className="w-full text-left text-sm">
            <thead className="border-y bg-slate-50 text-slate-500"><tr><th className="px-6 py-3">Pedido</th><th className="px-6 py-3">Data</th><th className="px-6 py-3">Itens</th><th className="px-6 py-3">Status</th><th className="px-6 py-3 text-right">Total</th></tr></thead>
            <tbody>
              {orders.map((order) => (
                <tr key={order.id} onClick={() => navigate(`/pedidos/${order.id}`)} className="cursor-pointer border-b last:border-0 hover:bg-slate-50">
                  <td className="px-6 py-4 font-mono font-semibold">{orderCode(order.id)}</td>
                  <td className="px-6 py-4 text-slate-500">{formatDate(order.dataPedido)}</td>
                  <td className="px-6 py-4 text-slate-600">{order.itens.map((i) => `${i.quantidade}× ${i.produtoNome}`).join(', ')}</td>
                  <td className="px-6 py-4"><StatusBadge status={order.status} /></td>
                  <td className="px-6 py-4 text-right font-semibold tabular-nums">{money(order.total)}</td>
                </tr>
              ))}
              {orders.length === 0 && <tr><td colSpan={5} className="p-8 text-center text-slate-500">Este cliente ainda não fez pedidos.</td></tr>}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
