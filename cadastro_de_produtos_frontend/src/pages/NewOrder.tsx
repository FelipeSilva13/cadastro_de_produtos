import { Minus, Plus, Search, ShoppingCart, Trash2 } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet, apiPost } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { useProducts } from '../contexts/ProductContext';
import { errorMessage, money } from '../lib/format';
import type { Product } from '../types/product';
import type { CartItem, Customer, Order } from '../types/sales';

export function NewOrder() {
  const navigate = useNavigate();
  const [params] = useSearchParams();
  const { products, fetchProducts } = useProducts();
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerId, setCustomerId] = useState(params.get('cliente') ?? '');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [discount, setDiscount] = useState(0);
  const [search, setSearch] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetchProducts();
    apiGet<Customer[]>('/clientes').then(setCustomers).catch(() => toast.error('Não foi possível carregar os clientes.'));
  }, [fetchProducts]);

  const subtotal = useMemo(() => cart.reduce((sum, item) => sum + item.precoUnitario * item.quantidade, 0), [cart]);
  const effectiveDiscount = Math.min(discount, subtotal);
  const total = subtotal - effectiveDiscount;
  const units = cart.reduce((sum, item) => sum + item.quantidade, 0);

  const visibleProducts = products.filter((product) => {
    const term = search.trim().toLowerCase();
    return !term || product.name.toLowerCase().includes(term) || String(product.numero).includes(term);
  });

  const inCart = (id: Product['id']) => cart.find((item) => String(item.productId) === String(id));

  const setQuantity = (product: Pick<CartItem, 'productId' | 'estoque'>, quantity: number) => {
    const qty = Math.max(0, Math.min(product.estoque, Math.floor(quantity) || 0));
    setCart((items) => qty === 0
      ? items.filter((item) => String(item.productId) !== String(product.productId))
      : items.map((item) => String(item.productId) === String(product.productId) ? { ...item, quantidade: qty } : item));
  };

  const add = (product: Product) => {
    const existing = inCart(product.id);
    if (existing) return setQuantity(existing, existing.quantidade + 1);
    setCart((items) => [...items, { productId: product.id, nome: product.name, precoUnitario: product.price, quantidade: 1, estoque: product.stock }]);
  };

  const submit = async () => {
    if (!customerId) return toast.error('Selecione um cliente.');
    if (!cart.length) return toast.error('Adicione pelo menos um produto.');
    setSaving(true);
    try {
      const order = await apiPost<Order>('/pedidos', {
        clienteId: Number(customerId),
        itens: cart.map((item) => ({ produtoId: Number(item.productId), quantidade: item.quantidade })),
        desconto: effectiveDiscount,
      });
      toast.success('Pedido criado. Confirme o pagamento para baixar o estoque.');
      navigate(`/pedidos/${order.id}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível criar o pedido.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title="Novo pedido"
        subtitle="Selecione o cliente, adicione produtos e confira o total"
        actionButton={<Button asChild variant="outline"><Link to="/pedidos">Voltar aos pedidos</Link></Button>}
      />
      <main className="mx-auto grid max-w-[1440px] gap-6 px-5 pb-10 sm:px-8 lg:grid-cols-[1fr_420px]">
        <div className="space-y-6">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <label htmlFor="cliente" className="font-semibold">1. Cliente *</label>
              <Link to="/clientes/novo" className="text-sm font-semibold text-blue-600 hover:underline">＋ Cadastrar cliente</Link>
            </div>
            <select id="cliente" className="mt-3 h-11 w-full rounded-xl border border-slate-200 bg-slate-50 px-4" value={customerId} onChange={(e) => setCustomerId(e.target.value)}>
              <option value="">Selecionar cliente...</option>
              {customers.map((customer) => <option key={customer.id} value={customer.id}>{customer.nome} — {customer.email}</option>)}
            </select>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white shadow-sm">
            <div className="flex flex-col gap-3 p-6 pb-4 sm:flex-row sm:items-center sm:justify-between">
              <h2 className="font-semibold">2. Produtos</h2>
              <label className="relative sm:w-72">
                <Search className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Buscar por nome ou número" className="h-10 w-full rounded-lg border border-slate-200 bg-slate-50 pl-9 pr-3 text-sm" />
              </label>
            </div>
            {visibleProducts.length === 0 && <p className="border-t p-8 text-center text-slate-500">Nenhum produto encontrado.</p>}
            {visibleProducts.map((product) => {
              const item = inCart(product.id);
              const outOfStock = product.stock <= 0;
              return (
                <div key={product.id} className={`flex flex-wrap items-center justify-between gap-4 border-t px-6 py-4 ${outOfStock ? 'opacity-50' : ''}`}>
                  <div>
                    <p className="font-semibold">{product.name}</p>
                    <p className="text-sm text-slate-500">#{product.numero} · {outOfStock ? 'Sem estoque' : `Estoque: ${product.stock}`}</p>
                  </div>
                  <div className="flex items-center gap-4">
                    <strong className="tabular-nums">{money(product.price)}</strong>
                    {item ? (
                      <div className="flex items-center gap-2">
                        <Button size="icon" variant="outline" onClick={() => setQuantity(item, item.quantidade - 1)} aria-label="Diminuir"><Minus className="h-4 w-4" /></Button>
                        <Input type="number" min={1} max={product.stock} value={item.quantidade} onChange={(e) => setQuantity(item, Number(e.target.value))} className="h-9 w-16 text-center" aria-label={`Quantidade de ${product.name}`} />
                        <Button size="icon" variant="outline" disabled={item.quantidade >= product.stock} onClick={() => add(product)} aria-label="Aumentar"><Plus className="h-4 w-4" /></Button>
                      </div>
                    ) : (
                      <Button variant="outline" disabled={outOfStock} onClick={() => add(product)}><Plus className="mr-1 h-4 w-4" />Adicionar</Button>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        </div>

        <aside className="h-fit overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm lg:sticky lg:top-6">
          <div className="border-b p-6">
            <h2 className="flex items-center gap-2 text-lg font-bold"><ShoppingCart className="h-5 w-5" />Resumo do pedido</h2>
            <p className="text-sm text-slate-500">{cart.length} {cart.length === 1 ? 'produto' : 'produtos'} · {units} {units === 1 ? 'unidade' : 'unidades'}</p>
          </div>
          {cart.length === 0 ? <p className="p-10 text-center text-slate-500">Nenhum produto adicionado</p> : cart.map((item) => (
            <div key={item.productId} className="flex justify-between gap-3 border-b px-6 py-4">
              <div><p className="font-semibold">{item.nome}</p><p className="text-sm text-slate-500">{item.quantidade} × {money(item.precoUnitario)}</p></div>
              <div className="flex items-center gap-2">
                <strong className="tabular-nums">{money(item.precoUnitario * item.quantidade)}</strong>
                <Button size="icon" variant="ghost" className="text-slate-400 hover:text-rose-600" onClick={() => setQuantity(item, 0)} aria-label={`Remover ${item.nome}`}><Trash2 className="h-4 w-4" /></Button>
              </div>
            </div>
          ))}
          <div className="space-y-3 bg-slate-50 p-6">
            <p className="flex justify-between"><span>Subtotal</span><span className="font-semibold tabular-nums">{money(subtotal)}</span></p>
            <label className="flex items-center justify-between gap-3 text-sm">
              <span>Desconto (R$)</span>
              <Input className="h-9 w-32 bg-white text-right" type="number" min="0" step="0.01" value={discount || ''} placeholder="0,00" onChange={(e) => setDiscount(Math.max(0, Number(e.target.value)))} />
            </label>
            {discount > subtotal && subtotal > 0 && <p className="text-xs text-amber-700">Desconto limitado ao subtotal.</p>}
            <div className="flex justify-between border-t pt-3 text-2xl font-extrabold"><span>Total</span><span className="tabular-nums">{money(total)}</span></div>
          </div>
          <div className="p-6">
            <Button onClick={submit} disabled={saving || !cart.length || !customerId} className="h-12 w-full bg-slate-950 text-base">
              {saving ? 'Criando...' : 'Criar pedido'}
            </Button>
            <p className="mt-3 text-center text-xs text-slate-500">O estoque é baixado quando o pagamento for confirmado.</p>
          </div>
        </aside>
      </main>
    </div>
  );
}
