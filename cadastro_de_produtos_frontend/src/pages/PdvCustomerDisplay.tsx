import { CheckCircle2, Maximize, ShoppingBasket } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { ProductThumb } from '../components/ProductThumb';
import { money, PAYMENT_LABEL } from '../lib/format';
import { openPdvChannel, readSavedSnapshot, type PdvSnapshot } from '../lib/pdv';

const IDLE: PdvSnapshot = { status: 'livre', itens: [], ultimoItemId: null, subtotal: 0, desconto: 0, total: 0 };

/** Depois de concluída, a mensagem de agradecimento fica na tela por este tempo. */
const THANKS_MS = 20000;

/**
 * Tela voltada para o cliente: abra em uma segunda janela (botão "Tela do cliente"
 * ou F9 no PDV) e arraste para o monitor do cliente. Atualiza em tempo real.
 */
export function PdvCustomerDisplay() {
  const [snapshot, setSnapshot] = useState<PdvSnapshot>(() => readSavedSnapshot() ?? IDLE);
  const [expired, setExpired] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);

  useEffect(() => {
    const channel = openPdvChannel((next) => { setSnapshot(next); setExpired(false); });
    channel.hello();
    // Fallback para navegadores sem BroadcastChannel: lê o estado salvo.
    const onStorage = () => { const saved = readSavedSnapshot(); if (saved) { setSnapshot(saved); setExpired(false); } };
    window.addEventListener('storage', onStorage);
    return () => { channel.close(); window.removeEventListener('storage', onStorage); };
  }, []);

  useEffect(() => {
    if (snapshot.status !== 'concluida') return;
    const id = setTimeout(() => setExpired(true), THANKS_MS);
    return () => clearTimeout(id);
  }, [snapshot]);

  useEffect(() => {
    listRef.current?.lastElementChild?.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
  }, [snapshot.itens.length, snapshot.ultimoItemId]);

  useEffect(() => { document.title = 'SysVendas · Tela do cliente'; }, []);

  const view = snapshot.status === 'concluida' && expired ? IDLE : snapshot;
  const ultimo = view.itens.find((i) => String(i.productId) === String(view.ultimoItemId)) ?? view.itens.at(-1);
  const unidades = view.itens.reduce((sum, i) => sum + i.quantidade, 0);

  return (
    <div className="relative flex h-screen flex-col bg-gradient-to-br from-slate-50 to-blue-50 text-slate-900">
      <header className="flex items-center gap-3 px-10 py-6">
        <span className="grid h-12 w-12 place-items-center rounded-xl bg-blue-600 text-white"><ShoppingBasket className="h-6 w-6" /></span>
        <span className="text-3xl font-extrabold">SysVendas</span>
        {view.clienteNome && view.clienteNome !== 'Consumidor final' && view.status !== 'livre' && <span className="ml-6 text-xl text-slate-500">Olá, {view.clienteNome.split(' ')[0]}!</span>}
        <button
          onClick={() => document.documentElement.requestFullscreen?.()}
          className="ml-auto rounded-lg p-2 text-slate-400 hover:bg-white hover:text-slate-700"
          aria-label="Tela cheia"
          title="Tela cheia"
        >
          <Maximize className="h-5 w-5" />
        </button>
      </header>

      {view.status === 'livre' && (
        <div className="grid flex-1 place-items-center text-center">
          <div>
            <p className="text-6xl font-extrabold tracking-tight">Bem-vindo!</p>
            <p className="mt-4 text-3xl text-slate-500">Caixa livre</p>
          </div>
        </div>
      )}

      {view.status === 'concluida' && (
        <div className="grid flex-1 place-items-center text-center">
          <div>
            <CheckCircle2 className="mx-auto h-24 w-24 text-emerald-500" />
            <p className="mt-6 text-6xl font-extrabold tracking-tight">Obrigado pela preferência!</p>
            <p className="mt-6 text-3xl text-slate-500">
              Total pago {money(view.total)}{view.formaPagamento ? ` · ${PAYMENT_LABEL[view.formaPagamento]}` : ''}
            </p>
            {!!view.troco && view.troco > 0 && (
              <div className="mx-auto mt-8 inline-block rounded-3xl bg-amber-100 px-12 py-6 text-amber-900">
                <p className="text-xl font-bold uppercase tracking-widest">Seu troco</p>
                <p className="text-7xl font-extrabold tabular-nums">{money(view.troco)}</p>
              </div>
            )}
          </div>
        </div>
      )}

      {(view.status === 'venda' || view.status === 'pagamento') && (
        <main className="grid min-h-0 flex-1 gap-8 px-10 pb-10 lg:grid-cols-[1fr_520px]">
          <section className="flex min-h-0 flex-col rounded-3xl bg-white shadow-sm">
            <div className="flex justify-between border-b px-8 py-4 text-lg font-semibold text-slate-500">
              <span>Seus produtos</span><span>{unidades} {unidades === 1 ? 'item' : 'itens'}</span>
            </div>
            <ul ref={listRef} className="min-h-0 flex-1 divide-y overflow-auto px-8">
              {view.itens.map((item) => {
                const isLast = ultimo && String(item.productId) === String(ultimo.productId);
                return (
                  <li key={String(item.productId)} className={`flex items-center gap-4 py-4 text-2xl ${isLast ? 'font-bold text-blue-700' : ''}`}>
                    <span className="flex-1 truncate">{item.nome}</span>
                    <span className="text-xl text-slate-500 tabular-nums">{item.quantidade} × {money(item.precoUnitario)}</span>
                    <span className="w-40 text-right font-bold tabular-nums">{money(item.quantidade * item.precoUnitario)}</span>
                  </li>
                );
              })}
            </ul>
          </section>

          <aside className="flex flex-col gap-6">
            {ultimo && (
              <div className="flex items-center gap-5 rounded-3xl bg-white p-6 shadow-sm">
                <ProductThumb imageUrl={ultimo.imageUrl} className="h-32 w-32 bg-slate-100" />
                <div className="min-w-0">
                  <p className="text-lg font-semibold text-slate-500">Último produto</p>
                  <p className="text-3xl font-extrabold leading-tight">{ultimo.nome}</p>
                  <p className="mt-1 text-2xl tabular-nums text-slate-600">{ultimo.quantidade} × {money(ultimo.precoUnitario)}</p>
                </div>
              </div>
            )}

            <div className="mt-auto rounded-3xl bg-slate-900 p-8 text-white shadow-lg">
              {view.desconto > 0 && (
                <div className="mb-3 space-y-1 text-2xl tabular-nums">
                  <div className="flex justify-between text-slate-300"><span>Subtotal</span><span>{money(view.subtotal)}</span></div>
                  <div className="flex justify-between text-emerald-300"><span>Desconto</span><span>− {money(view.desconto)}</span></div>
                </div>
              )}
              <p className="text-xl font-semibold uppercase tracking-widest text-slate-400">Total</p>
              <p className="text-8xl font-extrabold tabular-nums">{money(view.total)}</p>

              {view.status === 'pagamento' && (
                <div className="mt-6 rounded-2xl bg-white/10 p-5 text-2xl">
                  <p>Pagamento: <strong>{view.formaPagamento ? PAYMENT_LABEL[view.formaPagamento] : '—'}</strong></p>
                  {view.formaPagamento === 'DINHEIRO' && view.valorRecebido != null && (
                    <div className="mt-2 flex justify-between tabular-nums"><span>Recebido {money(view.valorRecebido)}</span>{view.troco != null && <span className="font-bold text-amber-300">Troco {money(view.troco)}</span>}</div>
                  )}
                  {view.formaPagamento === 'PIX' && <p className="mt-2 text-slate-300">Faça o Pix e aguarde a confirmação do operador.</p>}
                  {view.formaPagamento === 'CARTAO' && <p className="mt-2 text-slate-300">Insira ou aproxime seu cartão na maquininha.</p>}
                </div>
              )}
            </div>
          </aside>
        </main>
      )}
    </div>
  );
}
