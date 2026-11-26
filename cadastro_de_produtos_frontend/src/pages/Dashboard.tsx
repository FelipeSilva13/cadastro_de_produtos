import { AlertTriangle, CircleDollarSign, PackageX, ShoppingCart, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { StatusBadge } from '../components/StatusBadge';
import { Button } from '../components/ui/button';
import { STATUS_FLOW, STATUS_LABEL, errorMessage, formatDate, money, orderCode } from '../lib/format';
import type { DashboardData, OrderStatus } from '../types/sales';

const card = 'rounded-2xl border border-slate-200 bg-white p-6 shadow-sm';

export function Dashboard() {
  const [data, setData] = useState<DashboardData | null>(null);

  useEffect(() => {
    apiGet<DashboardData>('/dashboard')
      .then(setData)
      .catch((err) => toast.error(errorMessage(err, 'Não foi possível carregar o dashboard.')));
  }, []);

  const stats = [
    { label: 'Total de pedidos', value: data?.totalPedidos ?? '—', icon: ShoppingCart, color: 'bg-blue-100 text-blue-600' },
    { label: 'Total vendido', value: data ? money(data.totalVendido) : '—', icon: CircleDollarSign, color: 'bg-emerald-100 text-emerald-600', hint: data ? `Ticket médio ${money(data.ticketMedio)}` : undefined },
    { label: 'Produtos em falta', value: data?.produtosEmFalta.length ?? '—', icon: PackageX, color: 'bg-rose-100 text-rose-600', hint: data ? `${data.produtosEstoqueBaixo.length} com estoque baixo` : undefined },
    { label: 'Clientes', value: data?.totalClientes ?? '—', icon: Users, color: 'bg-violet-100 text-violet-600' },
  ];

  const statuses: OrderStatus[] = [...STATUS_FLOW, 'CANCELADO'];
  const maxStatus = Math.max(1, ...statuses.map((s) => data?.pedidosPorStatus[s] ?? 0));

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title="Dashboard"
        subtitle="Visão geral de vendas, pedidos e estoque"
        actionButton={<>
          <Button asChild variant="outline"><Link to="/clientes/novo">＋ Cliente</Link></Button>
          <Button asChild className="bg-slate-950"><Link to="/pedidos/novo">＋ Novo pedido</Link></Button>
        </>}
      />
      <main className="mx-auto max-w-[1440px] space-y-6 px-5 pb-10 sm:px-8">
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-4">
          {stats.map(({ label, value, icon: Icon, color, hint }) => (
            <section key={label} className={`${card} flex items-center justify-between`}>
              <div>
                <p className="text-sm text-slate-500">{label}</p>
                <p className="mt-1 text-3xl font-extrabold tabular-nums text-slate-950">{value}</p>
                {hint && <p className="mt-1 text-xs text-slate-500">{hint}</p>}
              </div>
              <span className={`grid h-12 w-12 place-items-center rounded-full ${color}`}><Icon className="h-6 w-6" /></span>
            </section>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[1fr_1.4fr]">
          <section className={card}>
            <h2 className="mb-5 font-bold text-slate-950">Pedidos por status</h2>
            <div className="space-y-4">
              {statuses.map((status) => {
                const count = data?.pedidosPorStatus[status] ?? 0;
                return (
                  <div key={status}>
                    <div className="mb-1 flex justify-between text-sm"><span className="text-slate-600">{STATUS_LABEL[status]}</span><strong className="tabular-nums">{count}</strong></div>
                    <div className="h-2 rounded-full bg-slate-100">
                      <div className={`h-2 rounded-full ${status === 'CANCELADO' ? 'bg-rose-400' : 'bg-blue-600'}`} style={{ width: `${(count / maxStatus) * 100}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className={card}>
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-bold text-slate-950">Últimos pedidos</h2>
              <Link to="/pedidos" className="text-sm font-semibold text-blue-600 hover:underline">Ver todos</Link>
            </div>
            {data && data.ultimosPedidos.length === 0 && <p className="py-6 text-center text-slate-500">Nenhum pedido ainda.</p>}
            <ul className="divide-y">
              {data?.ultimosPedidos.map((order) => (
                <li key={order.id}>
                  <Link to={`/pedidos/${order.id}`} className="flex items-center justify-between gap-3 py-3 hover:bg-slate-50">
                    <div>
                      <p className="font-mono font-semibold">{orderCode(order.id)}</p>
                      <p className="text-sm text-slate-500">{order.clienteNome} · {formatDate(order.dataPedido)}</p>
                    </div>
                    <div className="flex items-center gap-3"><StatusBadge status={order.status} /><strong className="tabular-nums">{money(order.total)}</strong></div>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <section className={card}>
          <div className="mb-4 flex items-center justify-between">
            <h2 className="flex items-center gap-2 font-bold text-slate-950"><AlertTriangle className="h-5 w-5 text-rose-500" />Produtos em falta e com estoque baixo</h2>
            <Link to="/estoque" className="text-sm font-semibold text-blue-600 hover:underline">Controle de estoque</Link>
          </div>
          {data && data.produtosEmFalta.length + data.produtosEstoqueBaixo.length === 0 && (
            <p className="py-6 text-center text-slate-500">Todos os produtos estão com estoque em dia.</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {[...(data?.produtosEmFalta ?? []), ...(data?.produtosEstoqueBaixo ?? [])].map((product) => (
              <div key={product.id} className="flex items-center justify-between rounded-xl border border-slate-200 p-4">
                <div><p className="font-semibold">{product.name}</p><p className="text-xs text-slate-500">#{product.numero}</p></div>
                <span className={`rounded-full px-3 py-1 text-xs font-bold ${product.stock <= 0 ? 'bg-rose-100 text-rose-700' : 'bg-amber-100 text-amber-800'}`}>
                  {product.stock <= 0 ? 'Em falta' : `${product.stock} un.`}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}
