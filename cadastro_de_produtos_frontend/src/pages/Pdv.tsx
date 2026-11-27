import {
  Banknote, BadgeCheck, CreditCard, LogOut, Monitor, RefreshCw, TriangleAlert, Package, Percent, Printer, QrCode, ScanBarcode, Search, ShoppingBasket, Trash2, User, X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ReactNode } from 'react';
import { useNavigate } from 'react-router-dom';
import { toast } from 'sonner';
import { PdvLogin } from '../components/PdvLogin';
import { useAuth } from '../contexts/AuthContext';
import { isAdmin } from '../lib/auth';
import { ApiError, apiGet, apiPost } from '../api/api';
import { ProductThumb } from '../components/ProductThumb';
import { useProducts } from '../contexts/ProductContext';
import { errorMessage, formatDateTime, money, orderCode, PAYMENT_LABEL } from '../lib/format';
import {
  beep, buildProductIndex, caixaLabel, cashSuggestions, openPdvChannel, parseScan, readCaixaNumber, readCaixaSession,
  saveCaixaNumber, saveCaixaSession,
  type FinalizacaoVenda, type PdvItem, type PdvSnapshot, type VendaPdvResponse,
} from '../lib/pdv';
import type { Product } from '../types/product';
import type { Customer, Operator, PaymentMethod } from '../types/sales';

const CART_KEY = 'sysvendas-pdv-carrinho';

type Modal = null | 'pagamento' | 'quantidade' | 'desconto' | 'busca' | 'cliente' | 'cancelar' | 'sair';

/** Para onde vai o operador ao encerrar a sessão: tela de login do caixa ou início do sistema. */
type SaidaDestino = 'login' | 'inicio';

interface SavedCart { itens: PdvItem[]; desconto: number; cliente: Customer | null }

interface VendaConcluida { venda: VendaPdvResponse; itens: PdvItem[]; subtotal: number; confirmacao: FinalizacaoVenda }

const sameId = (a: unknown, b: unknown) => a != null && b != null && String(a) === String(b);

function loadCart(): SavedCart {
  try {
    const raw = localStorage.getItem(CART_KEY);
    if (raw) return JSON.parse(raw) as SavedCart;
  } catch { /* carrinho corrompido: começa vazio */ }
  return { itens: [], desconto: 0, cliente: null };
}

/** Aceita "50", "50,5", "1.234,56" ou "50.5". */
function parseMoney(value: string): number | null {
  const v = value.trim();
  if (!v) return null;
  const normalized = v.includes(',') ? v.replace(/\./g, '').replace(',', '.') : v;
  const n = Number(normalized);
  return Number.isFinite(n) ? n : null;
}

const PAYMENT_OPTIONS: { value: PaymentMethod; key: string; icon: typeof Banknote }[] = [
  { value: 'DINHEIRO', key: 'D', icon: Banknote },
  { value: 'PIX', key: 'P', icon: QrCode },
  { value: 'CARTAO', key: 'C', icon: CreditCard },
];

export function Pdv() {
  const { products, fetchProducts } = useProducts();
  const saved = useMemo(loadCart, []);
  const [itens, setItens] = useState<PdvItem[]>(saved.itens);
  const [selectedId, setSelectedId] = useState<PdvItem['productId'] | null>(saved.itens.at(-1)?.productId ?? null);
  const [lastId, setLastId] = useState<PdvItem['productId'] | null>(saved.itens.at(-1)?.productId ?? null);
  const [desconto, setDesconto] = useState(saved.desconto);
  const [cliente, setCliente] = useState<Customer | null>(saved.cliente);
  const [modal, setModal] = useState<Modal>(null);
  const [scan, setScan] = useState('');
  const [feedback, setFeedback] = useState<{ kind: 'ok' | 'erro'; text: string } | null>(null);
  const [consultando, setConsultando] = useState(false);
  const [forma, setForma] = useState<PaymentMethod>('DINHEIRO');
  const [recebido, setRecebido] = useState('');
  const [finalizando, setFinalizando] = useState(false);
  const [concluida, setConcluida] = useState<VendaConcluida | null>(null);
  const { user, logout } = useAuth();
  const [caixaUsuarioId, setCaixaUsuarioId] = useState<number | null>(readCaixaSession);
  /** O caixa só fica aberto para o usuário logado que confirmou a senha nesta aba. */
  const operador = user && caixaUsuarioId === user.id ? user : null;
  const [numeroCaixa, setNumeroCaixa] = useState(readCaixaNumber);
  const [saidaDestino, setSaidaDestino] = useState<SaidaDestino>('login');
  const navigate = useNavigate();

  const inputRef = useRef<HTMLInputElement>(null);
  const modalRef = useRef<Modal>(null);
  modalRef.current = modal;
  const rowRefs = useRef(new Map<string, HTMLTableRowElement>());
  const index = useMemo(() => buildProductIndex(products), [products]);

  const subtotal = useMemo(() => itens.reduce((sum, i) => sum + i.precoUnitario * i.quantidade, 0), [itens]);
  const descontoEf = Math.min(desconto, subtotal);
  const total = Math.max(0, subtotal - descontoEf);
  const unidades = itens.reduce((sum, i) => sum + i.quantidade, 0);
  const selected = itens.find((i) => sameId(i.productId, selectedId)) ?? null;
  const ultimo = itens.find((i) => sameId(i.productId, lastId)) ?? null;
  const valorRecebido = forma === 'DINHEIRO' ? parseMoney(recebido) : null;
  const troco = valorRecebido != null ? valorRecebido - total : null;

  useEffect(() => { fetchProducts(); }, [fetchProducts]);

  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify({ itens, desconto, cliente } satisfies SavedCart));
  }, [itens, desconto, cliente]);

  // Mantém o cursor sempre no campo do leitor quando não há janela aberta.
  useEffect(() => {
    if (!modal) inputRef.current?.focus();
  }, [modal, concluida]);

  useEffect(() => {
    if (lastId != null) rowRefs.current.get(String(lastId))?.scrollIntoView({ block: 'nearest' });
  }, [lastId, itens.length]);

  // --- Tela do cliente -----------------------------------------------------
  const snapshot: PdvSnapshot = useMemo(() => {
    if (concluida) {
      const { pedido, valorRecebido: vr, troco: t } = concluida.venda;
      return {
        status: 'concluida', itens: concluida.itens, ultimoItemId: null, subtotal: concluida.subtotal,
        desconto: pedido.desconto, total: pedido.total, formaPagamento: pedido.pagamento?.formaPagamento ?? null,
        valorRecebido: vr, troco: t, clienteNome: pedido.clienteNome,
      };
    }
    return {
      status: modal === 'pagamento' ? 'pagamento' : itens.length ? 'venda' : 'livre',
      itens, ultimoItemId: lastId, subtotal, desconto: descontoEf, total,
      formaPagamento: modal === 'pagamento' ? forma : null,
      valorRecebido: modal === 'pagamento' ? valorRecebido : null,
      troco: modal === 'pagamento' && troco != null && troco >= 0 ? troco : null,
      clienteNome: cliente?.nome ?? null,
    };
  }, [concluida, modal, itens, lastId, subtotal, descontoEf, total, forma, valorRecebido, troco, cliente]);

  const snapshotRef = useRef(snapshot);
  snapshotRef.current = snapshot;
  const channelRef = useRef<ReturnType<typeof openPdvChannel> | null>(null);

  useEffect(() => {
    const channel = openPdvChannel(undefined, () => channel.publish(snapshotRef.current));
    channelRef.current = channel;
    return () => channel.close();
  }, []);

  useEffect(() => { channelRef.current?.publish(snapshot); }, [snapshot]);

  const abrirTelaCliente = () => {
    window.open('/pdv/cliente', 'sysvendas-tela-cliente', 'popup,width=1280,height=800');
  };

  // --- Operações do carrinho -----------------------------------------------
  const fail = (text: string) => {
    beep('erro');
    setFeedback({ kind: 'erro', text });
  };

  const novaVenda = () => {
    setConcluida(null);
    setFeedback(null);
  };

  const addProduct = (base: PdvItem[], product: Product, quantidade: number, codigo: string) => {
    const atual = base.find((i) => sameId(i.productId, product.id));
    const novaQtd = (atual?.quantidade ?? 0) + quantidade;
    if (novaQtd > product.stock) {
      fail(`Estoque insuficiente para ${product.name} (disponível: ${product.stock})`);
      return;
    }
    setItens(atual
      ? base.map((i) => (sameId(i.productId, product.id) ? { ...i, quantidade: novaQtd, estoque: product.stock } : i))
      : [...base, {
        productId: product.id, codigo: product.codigoBarras || codigo, nome: product.name,
        precoUnitario: product.price, quantidade, estoque: product.stock, imageUrl: product.imageUrl,
      }]);
    setSelectedId(product.id);
    setLastId(product.id);
    beep('ok');
    setFeedback({ kind: 'ok', text: `${quantidade} × ${product.name} — ${money(product.price * quantidade)}` });
  };

  const handleScan = async (raw: string) => {
    const { quantidade, codigo } = parseScan(raw);
    if (!codigo) return;
    const base = concluida ? [] : itens;
    if (concluida) novaVenda();

    let product = index.get(codigo);
    if (!product) {
      setConsultando(true);
      try {
        product = await apiGet<Product>(`/produtos/codigo/${encodeURIComponent(codigo)}`);
      } catch (err) {
        fail(err instanceof ApiError && err.status === 404
          ? `Produto não encontrado: ${codigo}`
          : errorMessage(err, 'Erro ao consultar o produto'));
        return;
      } finally {
        setConsultando(false);
      }
    }
    addProduct(base, product, quantidade, codigo);
  };

  const changeQuantity = (id: PdvItem['productId'], quantidade: number) => {
    const item = itens.find((i) => sameId(i.productId, id));
    if (!item) return;
    if (quantidade <= 0) return removeItem(id);
    if (quantidade > item.estoque) return fail(`Estoque insuficiente para ${item.nome} (disponível: ${item.estoque})`);
    setItens(itens.map((i) => (sameId(i.productId, id) ? { ...i, quantidade } : i)));
    setLastId(id);
    setFeedback({ kind: 'ok', text: `${item.nome}: quantidade ${quantidade}` });
  };

  const removeItem = (id: PdvItem['productId']) => {
    const item = itens.find((i) => sameId(i.productId, id));
    const restantes = itens.filter((i) => !sameId(i.productId, id));
    setItens(restantes);
    const novo = restantes.at(-1)?.productId ?? null;
    setSelectedId(novo);
    setLastId(novo);
    if (item) setFeedback({ kind: 'ok', text: `Item removido: ${item.nome}` });
  };

  const moveSelection = (delta: number) => {
    if (!itens.length) return;
    const pos = itens.findIndex((i) => sameId(i.productId, selectedId));
    const next = Math.min(itens.length - 1, Math.max(0, (pos < 0 ? itens.length : pos) + delta));
    setSelectedId(itens[next].productId);
  };

  const cancelarVenda = () => {
    setItens([]);
    setDesconto(0);
    setCliente(null);
    setSelectedId(null);
    setLastId(null);
    setModal(null);
    setFeedback({ kind: 'ok', text: 'Venda cancelada' });
  };

  const abrirPagamento = () => {
    if (!itens.length) return fail('Nenhum item na venda');
    setForma('DINHEIRO');
    setRecebido('');
    setModal('pagamento');
  };

  const finalizar = async () => {
    if (finalizando || !itens.length) return;
    const valor = forma === 'DINHEIRO' ? (valorRecebido ?? total) : null;
    if (valor != null && valor + 0.005 < total) return fail('Valor recebido menor que o total');
    setFinalizando(true);
    try {
      const venda = await apiPost<VendaPdvResponse>('/pdv/vendas', {
        numeroCaixa,
        clienteId: cliente?.id ?? null,
        itens: itens.map((i) => ({ produtoId: i.productId, quantidade: i.quantidade, precoUnitario: i.precoUnitario })),
        desconto: descontoEf,
        formaPagamento: forma,
        valorRecebido: valor,
      });
      const confirmacao = await verificarFinalizacao(venda);
      if (confirmacao.finalizado) {
        beep('fim');
        toast.success(confirmacao.mensagem, { description: `Total ${money(venda.pedido.total)}${venda.troco > 0 ? ` · troco ${money(venda.troco)}` : ''}` });
      } else {
        beep('erro');
        toast.warning(confirmacao.mensagem, { description: 'Confira o pedido na tela de Pedidos.' });
      }
      setConcluida({ venda, itens, subtotal, confirmacao });
      setItens([]);
      setDesconto(0);
      setCliente(null);
      setSelectedId(null);
      setLastId(null);
      setModal(null);
      setFeedback(null);
      fetchProducts();
    } catch (err) {
      fail(errorMessage(err, 'Não foi possível finalizar a venda'));
    } finally {
      setFinalizando(false);
    }
  };

  /** Depois de gravar, confere no servidor se o pedido ficou realmente finalizado. */
  const verificarFinalizacao = async (venda: VendaPdvResponse): Promise<FinalizacaoVenda> => {
    try {
      return await apiGet<FinalizacaoVenda>(`/pdv/vendas/${venda.pedido.id}/finalizacao`);
    } catch {
      return {
        pedidoId: venda.pedido.id,
        status: venda.pedido.status,
        finalizado: venda.finalizado,
        mensagem: venda.finalizado
          ? `${venda.mensagem} (não foi possível reconferir agora)`
          : `Não foi possível confirmar a finalização do pedido ${orderCode(venda.pedido.id)}`,
      };
    }
  };

  const entrar = (op: Operator, caixa: number) => {
    saveCaixaNumber(caixa);
    setNumeroCaixa(caixa);
    saveCaixaSession(op.id);
    setCaixaUsuarioId(op.id);
    setFeedback(null);
    toast.success(`${caixaLabel(caixa)} aberto por ${op.nome}`);
  };

  /** Encerra a sessão do operador (cancelando a venda aberta, se houver). */
  const encerrarSessao = (destino: SaidaDestino) => {
    setItens([]);
    setDesconto(0);
    setCliente(null);
    setSelectedId(null);
    setLastId(null);
    setScan('');
    setFeedback(null);
    setConcluida(null);
    setModal(null);
    saveCaixaSession(null);
    setCaixaUsuarioId(null);
    if (destino === 'login') {
      logout(); // trocar operador: o próximo entra com o próprio usuário e senha
    } else if (isAdmin(user)) {
      navigate('/'); // administrador volta ao painel, ainda logado
    } else {
      logout();
      navigate('/login');
    }
  };

  /** "Sair" e "Trocar operador": com venda aberta, pede confirmação antes. */
  const sairDoCaixa = (destino: SaidaDestino) => {
    if (itens.length) {
      setSaidaDestino(destino);
      setModal('sair');
      return;
    }
    encerrarSessao(destino);
  };

  // --- Atalhos de teclado ----------------------------------------------------
  const keyHandler = useRef<(e: KeyboardEvent) => void>(() => {});
  keyHandler.current = (e: KeyboardEvent) => {
    if (!operador) return;
    if (e.key === 'F9') { e.preventDefault(); abrirTelaCliente(); return; }
    if (modal) {
      if (e.key === 'Escape') { e.preventDefault(); setModal(null); }
      return;
    }
    const inputVazio = scan === '';
    switch (e.key) {
      case 'F2': e.preventDefault(); abrirPagamento(); break;
      case 'F3': e.preventDefault(); setModal('busca'); break;
      case 'F4': e.preventDefault(); if (selected) setModal('quantidade'); break;
      case 'F7': e.preventDefault(); if (itens.length) setModal('desconto'); break;
      case 'F8': e.preventDefault(); setModal('cliente'); break;
      case 'Delete': if (inputVazio && selected) { e.preventDefault(); removeItem(selected.productId); } break;
      case 'ArrowUp': e.preventDefault(); moveSelection(-1); break;
      case 'ArrowDown': e.preventDefault(); moveSelection(1); break;
      case '+': if (inputVazio && selected) { e.preventDefault(); changeQuantity(selected.productId, selected.quantidade + 1); } break;
      case '-': if (inputVazio && selected) { e.preventDefault(); changeQuantity(selected.productId, selected.quantidade - 1); } break;
      case 'Escape':
        e.preventDefault();
        if (!inputVazio) setScan('');
        else if (itens.length) setModal('cancelar');
        break;
    }
  };

  useEffect(() => {
    const listener = (e: KeyboardEvent) => keyHandler.current(e);
    window.addEventListener('keydown', listener);
    return () => window.removeEventListener('keydown', listener);
  }, []);

  const onSubmitScan = (event: React.FormEvent) => {
    event.preventDefault();
    const value = scan;
    setScan('');
    if (!value.trim()) {
      if (concluida) novaVenda();
      return;
    }
    handleScan(value);
  };

  // --- Render ------------------------------------------------------------------
  if (!operador) return <PdvLogin key={user?.id ?? 'anon'} onLogin={entrar} loginAtual={user?.login} />;

  return (
    <>
      <div className="flex h-screen flex-col bg-slate-950 text-slate-100 print:hidden">
        <header className="flex h-14 shrink-0 items-center gap-4 border-b border-slate-800 bg-slate-900 px-4">
          <div className="flex items-center gap-2 font-bold">
            <span className="grid h-8 w-8 place-items-center rounded-md bg-blue-600"><ShoppingBasket className="h-4 w-4" /></span>
            <span className="text-lg">SysVendas · PDV</span>
            <span className="whitespace-nowrap rounded-md bg-blue-600/25 px-2 py-0.5 font-mono text-sm text-blue-200">{caixaLabel(numeroCaixa)}</span>
          </div>
          <span className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${itens.length ? 'bg-amber-500/20 text-amber-300' : 'bg-emerald-500/20 text-emerald-300'}`}>
            {itens.length ? 'Venda em andamento' : 'Caixa livre'}
          </span>
          <button onClick={() => setModal('cliente')} className="ml-2 flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
            <User className="h-4 w-4" />{cliente?.nome ?? 'Consumidor final'}<kbd className="kbd">F8</kbd>
          </button>
          <div className="ml-auto flex items-center gap-2">
            <span className="flex items-center gap-2 rounded-lg bg-slate-800 px-3 py-1.5 text-sm" title={`Login: ${operador.login}`}>
              <BadgeCheck className="h-4 w-4 text-emerald-400" />Operador: <strong>{operador.nome}</strong>
            </span>
            <button onClick={() => sairDoCaixa('login')} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
              <RefreshCw className="h-4 w-4" />Trocar operador
            </button>
            <Clock />
            <button onClick={abrirTelaCliente} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
              <Monitor className="h-4 w-4" />Tela do cliente<kbd className="kbd">F9</kbd>
            </button>
            <button onClick={() => sairDoCaixa('inicio')} className="flex items-center gap-2 rounded-lg px-3 py-1.5 text-sm text-slate-300 hover:bg-slate-800">
              <LogOut className="h-4 w-4" />Sair
            </button>
          </div>
        </header>

        <main className="grid min-h-0 flex-1 gap-4 p-4 lg:grid-cols-[1fr_400px]">
          <section className="flex min-h-0 flex-col gap-4">
            <form onSubmit={onSubmitScan} className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <label htmlFor="pdv-scan" className="mb-2 flex items-center gap-2 text-sm font-semibold uppercase tracking-wide text-slate-400">
                <ScanBarcode className="h-4 w-4" /> Código do produto
              </label>
              <input
                id="pdv-scan"
                ref={inputRef}
                value={scan}
                onChange={(e) => setScan(e.target.value)}
                onBlur={() => { if (!modalRef.current) requestAnimationFrame(() => { if (!modalRef.current) inputRef.current?.focus(); }); }}
                autoFocus
                autoComplete="off"
                spellCheck={false}
                placeholder="Passe o produto no leitor ou digite o código  ·  3*código para quantidade"
                className="w-full rounded-xl border-2 border-blue-500/60 bg-slate-950 px-5 py-4 font-mono text-3xl text-white outline-none placeholder:font-sans placeholder:text-base placeholder:text-slate-500 focus:border-blue-400"
              />
              <div className={`mt-2 min-h-6 text-base font-semibold ${feedback?.kind === 'erro' ? 'text-rose-400' : 'text-emerald-400'}`}>
                {consultando ? <span className="text-slate-400">Consultando produto…</span> : feedback?.text}
              </div>
            </form>

            <div className="min-h-0 flex-1 overflow-auto rounded-2xl border border-slate-800 bg-slate-900">
              {itens.length === 0 ? (
                concluida ? <VendaFinalizada concluida={concluida} onNova={novaVenda} /> : (
                  <div className="grid h-full place-items-center p-10 text-center text-slate-500">
                    <div>
                      <ScanBarcode className="mx-auto mb-4 h-16 w-16 text-slate-700" />
                      <p className="text-xl font-semibold text-slate-400">Caixa livre</p>
                      <p className="mt-1">Passe o primeiro produto no leitor para iniciar a venda.</p>
                    </div>
                  </div>
                )
              ) : (
                <table className="w-full text-left">
                  <thead className="sticky top-0 bg-slate-900 text-xs uppercase tracking-wide text-slate-400">
                    <tr className="border-b border-slate-800">
                      <th className="px-4 py-3 w-12">#</th>
                      <th className="px-4 py-3">Código</th>
                      <th className="px-4 py-3">Descrição</th>
                      <th className="px-4 py-3 text-right">Qtd</th>
                      <th className="px-4 py-3 text-right">Unit.</th>
                      <th className="px-4 py-3 text-right">Total</th>
                      <th className="w-10" />
                    </tr>
                  </thead>
                  <tbody>
                    {itens.map((item, i) => {
                      const isSelected = sameId(item.productId, selectedId);
                      return (
                        <tr
                          key={String(item.productId)}
                          ref={(el) => { if (el) rowRefs.current.set(String(item.productId), el); else rowRefs.current.delete(String(item.productId)); }}
                          onClick={() => setSelectedId(item.productId)}
                          className={`cursor-pointer border-b border-slate-800/70 text-lg ${isSelected ? 'bg-blue-600/25' : 'hover:bg-slate-800/60'}`}
                        >
                          <td className="px-4 py-3 text-slate-500">{i + 1}</td>
                          <td className="px-4 py-3 font-mono text-sm text-slate-400">{item.codigo}</td>
                          <td className="px-4 py-3 font-semibold">{item.nome}</td>
                          <td className="px-4 py-3 text-right tabular-nums">{item.quantidade}</td>
                          <td className="px-4 py-3 text-right tabular-nums text-slate-300">{money(item.precoUnitario)}</td>
                          <td className="px-4 py-3 text-right font-bold tabular-nums">{money(item.precoUnitario * item.quantidade)}</td>
                          <td className="pr-3">
                            <button aria-label={`Remover ${item.nome}`} onClick={(e) => { e.stopPropagation(); removeItem(item.productId); }} className="rounded-md p-1.5 text-slate-500 hover:bg-rose-500/20 hover:text-rose-300">
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          </section>

          <aside className="flex min-h-0 flex-col gap-4">
            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4">
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Último item</p>
              {ultimo ? (
                <div className="mt-3 flex gap-4">
                  <ProductThumb imageUrl={ultimo.imageUrl} className="h-20 w-20" />
                  <div className="min-w-0">
                    <p className="truncate text-xl font-bold">{ultimo.nome}</p>
                    <p className="mt-1 text-slate-400 tabular-nums">{ultimo.quantidade} × {money(ultimo.precoUnitario)}</p>
                    <p className="text-2xl font-extrabold tabular-nums text-blue-300">{money(ultimo.quantidade * ultimo.precoUnitario)}</p>
                  </div>
                </div>
              ) : <p className="mt-3 text-slate-500">—</p>}
            </div>

            <div className="rounded-2xl border border-slate-800 bg-slate-900 p-4 text-lg">
              <Row label={`Itens (${unidades} un.)`} value={money(subtotal)} />
              {descontoEf > 0 && <Row label="Desconto" value={`− ${money(descontoEf)}`} className="text-rose-300" />}
              <div className="mt-3 border-t border-slate-800 pt-3">
                <p className="text-sm font-semibold uppercase tracking-wide text-slate-400">Total</p>
                <p className="text-5xl font-extrabold tabular-nums text-emerald-400">{money(total)}</p>
              </div>
            </div>

            <button
              onClick={abrirPagamento}
              disabled={!itens.length}
              className="flex items-center justify-center gap-3 rounded-2xl bg-emerald-600 py-5 text-2xl font-extrabold text-white shadow-lg hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-slate-800 disabled:text-slate-500"
            >
              Finalizar venda <kbd className="kbd">F2</kbd>
            </button>

            <div className="grid grid-cols-2 gap-2 text-sm">
              <ShortcutButton k="F3" label="Buscar produto" icon={Search} onClick={() => setModal('busca')} />
              <ShortcutButton k="F4" label="Quantidade" icon={Package} onClick={() => selected && setModal('quantidade')} disabled={!selected} />
              <ShortcutButton k="F7" label="Desconto" icon={Percent} onClick={() => itens.length && setModal('desconto')} disabled={!itens.length} />
              <ShortcutButton k="Del" label="Remover item" icon={Trash2} onClick={() => selected && removeItem(selected.productId)} disabled={!selected} />
              <ShortcutButton k="Esc" label="Cancelar venda" icon={X} onClick={() => itens.length && setModal('cancelar')} disabled={!itens.length} />
              <ShortcutButton k="+ / −" label="Ajustar qtd." icon={Package} onClick={() => selected && changeQuantity(selected.productId, selected.quantidade + 1)} disabled={!selected} />
            </div>
            <p className="text-xs text-slate-500">↑ ↓ seleciona o item · 3*código lança 3 unidades</p>
          </aside>
        </main>
      </div>

      {modal === 'pagamento' && (
        <Dialog title="Pagamento" onClose={() => setModal(null)}>
          <div
            onKeyDown={(e) => {
              const option = PAYMENT_OPTIONS.find((o) => o.key === e.key.toUpperCase());
              if (option && !e.ctrlKey && !e.altKey) { e.preventDefault(); setForma(option.value); }
              if (e.key === 'Enter') { e.preventDefault(); finalizar(); }
            }}
          >
            <p className="text-center text-sm uppercase tracking-wide text-slate-400">Total a pagar</p>
            <p className="text-center text-5xl font-extrabold tabular-nums text-emerald-400">{money(total)}</p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {PAYMENT_OPTIONS.map(({ value, key, icon: Icon }) => (
                <button
                  key={value}
                  onClick={() => setForma(value)}
                  className={`flex flex-col items-center gap-2 rounded-xl border-2 p-4 text-lg font-bold ${forma === value ? 'border-blue-500 bg-blue-600/20 text-white' : 'border-slate-700 text-slate-300 hover:border-slate-500'}`}
                >
                  <Icon className="h-7 w-7" />{PAYMENT_LABEL[value]}<kbd className="kbd">{key}</kbd>
                </button>
              ))}
            </div>
            {forma === 'DINHEIRO' ? (
              <div className="mt-5">
                <label htmlFor="pdv-recebido" className="text-sm font-semibold text-slate-300">Valor recebido</label>
                <input
                  id="pdv-recebido"
                  autoFocus
                  inputMode="decimal"
                  value={recebido}
                  onChange={(e) => setRecebido(e.target.value.replace(/[^\d.,]/g, ''))}
                  placeholder={money(total)}
                  className="mt-1 w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-right text-3xl font-bold tabular-nums text-white outline-none focus:border-blue-500"
                />
                <div className="mt-2 flex flex-wrap gap-2">
                  {cashSuggestions(total).map((v) => (
                    <button key={v} onClick={() => setRecebido(v.toFixed(2).replace('.', ','))} className="rounded-lg bg-slate-800 px-3 py-1.5 text-sm font-semibold hover:bg-slate-700">
                      {money(v)}
                    </button>
                  ))}
                </div>
                <div className={`mt-4 flex items-baseline justify-between rounded-xl px-4 py-3 ${troco != null && troco < -0.005 ? 'bg-rose-500/15 text-rose-300' : 'bg-emerald-500/15 text-emerald-300'}`}>
                  <span className="font-semibold">{troco != null && troco < -0.005 ? 'Falta' : 'Troco'}</span>
                  <span className="text-3xl font-extrabold tabular-nums">{money(Math.abs(troco ?? 0))}</span>
                </div>
              </div>
            ) : (
              <PaymentFocus label={forma === 'PIX' ? 'Aguardando confirmação do Pix pelo cliente.' : 'Passe o cartão na maquininha.'} />
            )}
            <button
              onClick={finalizar}
              disabled={finalizando || (troco != null && troco < -0.005)}
              className="mt-5 w-full rounded-xl bg-emerald-600 py-4 text-xl font-extrabold text-white hover:bg-emerald-500 disabled:bg-slate-700 disabled:text-slate-400"
            >
              {finalizando ? 'Registrando…' : <>Confirmar pagamento <kbd className="kbd">Enter</kbd></>}
            </button>
          </div>
        </Dialog>
      )}

      {modal === 'quantidade' && selected && (
        <NumberPrompt
          title={`Quantidade — ${selected.nome}`}
          hint={`Disponível em estoque: ${selected.estoque}. Informe 0 para remover.`}
          initial={String(selected.quantidade)}
          onClose={() => setModal(null)}
          onConfirm={(value) => {
            const qty = Math.floor(Number(value));
            if (Number.isFinite(qty) && qty >= 0) { changeQuantity(selected.productId, qty); setModal(null); }
          }}
        />
      )}

      {modal === 'desconto' && (
        <NumberPrompt
          title="Desconto na venda"
          hint={`Em reais (ex.: 5,00) ou porcentagem (ex.: 10%). Subtotal: ${money(subtotal)}`}
          initial={desconto ? desconto.toFixed(2).replace('.', ',') : ''}
          allowPercent
          onClose={() => setModal(null)}
          onConfirm={(value) => {
            const v = value.trim();
            const amount = v.endsWith('%') ? subtotal * (parseMoney(v.slice(0, -1)) ?? 0) / 100 : parseMoney(v) ?? 0;
            const final = Math.max(0, Math.min(subtotal, Math.round(amount * 100) / 100));
            setDesconto(final);
            setFeedback({ kind: 'ok', text: final ? `Desconto aplicado: ${money(final)}` : 'Desconto removido' });
            setModal(null);
          }}
        />
      )}

      {modal === 'busca' && (
        <ProductSearch
          products={products}
          onClose={() => setModal(null)}
          onPick={(product) => {
            setModal(null);
            const base = concluida ? [] : itens;
            if (concluida) novaVenda();
            addProduct(base, product, 1, String(product.numero));
          }}
        />
      )}

      {modal === 'cliente' && (
        <CustomerPicker
          current={cliente}
          onClose={() => setModal(null)}
          onPick={(c) => { setCliente(c); setModal(null); }}
        />
      )}

      {modal === 'sair' && (
        <Dialog title={saidaDestino === 'inicio' ? 'Sair do caixa?' : 'Trocar operador?'} onClose={() => setModal(null)}>
          <div onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); encerrarSessao(saidaDestino); } }}>
            <p className="text-slate-300">
              Há uma venda em andamento com {itens.length} {itens.length === 1 ? 'item' : 'itens'} ({money(total)}).
              Para {saidaDestino === 'inicio' ? 'sair' : 'trocar de operador'}, ela será cancelada.
            </p>
            <div className="mt-5 flex gap-3">
              <button autoFocus onClick={() => encerrarSessao(saidaDestino)} className="flex-1 rounded-xl bg-rose-600 py-3 font-bold text-white hover:bg-rose-500">
                Cancelar venda e {saidaDestino === 'inicio' ? 'sair' : 'trocar'} <kbd className="kbd">Enter</kbd>
              </button>
              <button onClick={() => setModal(null)} className="flex-1 rounded-xl bg-slate-800 py-3 font-bold hover:bg-slate-700">
                Voltar à venda <kbd className="kbd">Esc</kbd>
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {modal === 'cancelar' && (
        <Dialog title="Cancelar venda?" onClose={() => setModal(null)}>
          <div onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); cancelarVenda(); } }}>
            <p className="text-slate-300">Todos os {itens.length} itens ({money(total)}) serão removidos.</p>
            <div className="mt-5 flex gap-3">
              <button autoFocus onClick={cancelarVenda} className="flex-1 rounded-xl bg-rose-600 py-3 font-bold text-white hover:bg-rose-500">
                Cancelar venda <kbd className="kbd">Enter</kbd>
              </button>
              <button onClick={() => setModal(null)} className="flex-1 rounded-xl bg-slate-800 py-3 font-bold hover:bg-slate-700">
                Voltar <kbd className="kbd">Esc</kbd>
              </button>
            </div>
          </div>
        </Dialog>
      )}

      {concluida && <Cupom concluida={concluida} />}
    </>
  );
}

// --- Componentes auxiliares --------------------------------------------------

function Clock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 15000);
    return () => clearInterval(id);
  }, []);
  return <span className="text-sm tabular-nums text-slate-400">{now.toLocaleDateString('pt-BR')} {now.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</span>;
}

function Row({ label, value, className = '' }: { label: string; value: string; className?: string }) {
  return <div className={`flex justify-between py-0.5 tabular-nums ${className}`}><span className="text-slate-400">{label}</span><span className="font-semibold">{value}</span></div>;
}

function ShortcutButton({ k, label, icon: Icon, onClick, disabled }: { k: string; label: string; icon: typeof Search; onClick: () => void; disabled?: boolean }) {
  return (
    <button onClick={onClick} disabled={disabled} className="flex items-center gap-2 rounded-xl border border-slate-800 bg-slate-900 px-3 py-2.5 text-left text-slate-200 hover:bg-slate-800 disabled:opacity-40">
      <Icon className="h-4 w-4 text-slate-400" /><span className="flex-1">{label}</span><kbd className="kbd">{k}</kbd>
    </button>
  );
}

function PaymentFocus({ label }: { label: string }) {
  // Mantém o foco dentro da janela para que Enter/atalhos funcionem.
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => { ref.current?.focus(); }, []);
  return <div ref={ref} tabIndex={-1} className="mt-5 rounded-xl bg-slate-800/60 px-4 py-6 text-center text-slate-300 outline-none">{label}</div>;
}

function Dialog({ title, children, onClose }: { title: string; children: ReactNode; onClose: () => void }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/80 p-4 print:hidden" onMouseDown={onClose}>
      <div className="w-full max-w-lg rounded-2xl border border-slate-700 bg-slate-900 p-6 text-slate-100 shadow-2xl" onMouseDown={(e) => e.stopPropagation()}>
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-xl font-bold">{title}</h2>
          <button onClick={onClose} aria-label="Fechar" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800"><X className="h-5 w-5" /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

function NumberPrompt({ title, hint, initial, allowPercent, onConfirm, onClose }: {
  title: string; hint: string; initial: string; allowPercent?: boolean; onConfirm: (value: string) => void; onClose: () => void;
}) {
  const [value, setValue] = useState(initial);
  return (
    <Dialog title={title} onClose={onClose}>
      <form onSubmit={(e) => { e.preventDefault(); onConfirm(value); }}>
        <input
          autoFocus
          onFocus={(e) => e.target.select()}
          inputMode="decimal"
          value={value}
          onChange={(e) => setValue(e.target.value.replace(allowPercent ? /[^\d.,%]/g : /[^\d]/g, ''))}
          className="w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-right text-3xl font-bold tabular-nums outline-none focus:border-blue-500"
        />
        <p className="mt-2 text-sm text-slate-400">{hint}</p>
        <button type="submit" className="mt-4 w-full rounded-xl bg-blue-600 py-3 font-bold text-white hover:bg-blue-500">Aplicar <kbd className="kbd">Enter</kbd></button>
      </form>
    </Dialog>
  );
}

function useListNavigation(length: number) {
  const [rawActive, setActive] = useState(0);
  const active = Math.max(0, Math.min(rawActive, length - 1));
  const onKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive((a) => Math.min(length - 1, a + 1)); }
    if (e.key === 'ArrowUp') { e.preventDefault(); setActive((a) => Math.max(0, a - 1)); }
  };
  return { active, setActive, onKeyDown };
}

function ProductSearch({ products, onPick, onClose }: { products: Product[]; onPick: (p: Product) => void; onClose: () => void }) {
  const [term, setTerm] = useState('');
  const results = useMemo(() => {
    const t = term.trim().toLowerCase();
    return products
      .filter((p) => !t || p.name.toLowerCase().includes(t) || String(p.numero).includes(t) || (p.codigoBarras ?? '').includes(t))
      .slice(0, 8);
  }, [products, term]);
  const nav = useListNavigation(results.length);
  return (
    <Dialog title="Buscar produto" onClose={onClose}>
      <input
        autoFocus
        value={term}
        onChange={(e) => { setTerm(e.target.value); nav.setActive(0); }}
        onKeyDown={(e) => {
          nav.onKeyDown(e);
          if (e.key === 'Enter' && results[nav.active]) { e.preventDefault(); onPick(results[nav.active]); }
        }}
        placeholder="Nome, número ou código de barras"
        className="w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-lg outline-none focus:border-blue-500"
      />
      <ul className="mt-3 max-h-80 space-y-1 overflow-auto">
        {results.length === 0 && <li className="px-3 py-6 text-center text-slate-500">Nenhum produto encontrado.</li>}
        {results.map((p, i) => (
          <li key={String(p.id)}>
            <button
              onMouseEnter={() => nav.setActive(i)}
              onClick={() => onPick(p)}
              disabled={p.stock <= 0}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left disabled:opacity-40 ${i === nav.active ? 'bg-blue-600/25' : 'hover:bg-slate-800'}`}
            >
              <ProductThumb imageUrl={p.imageUrl} className="h-10 w-10" />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold">{p.name}</span>
                <span className="block font-mono text-xs text-slate-400">{p.codigoBarras || `nº ${p.numero}`} · estoque {p.stock}</span>
              </span>
              <span className="font-bold tabular-nums">{money(p.price)}</span>
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function CustomerPicker({ current, onPick, onClose }: { current: Customer | null; onPick: (c: Customer | null) => void; onClose: () => void }) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [term, setTerm] = useState('');
  useEffect(() => { apiGet<Customer[]>('/clientes').then(setCustomers).catch(() => setCustomers([])); }, []);
  const options = useMemo(() => {
    const t = term.trim().toLowerCase();
    const list = customers.filter((c) => c.email !== 'consumidor.final@pdv.local'
      && (!t || c.nome.toLowerCase().includes(t) || c.email.toLowerCase().includes(t) || (c.telefone ?? '').includes(t)));
    return [null, ...list.slice(0, 7)] as (Customer | null)[];
  }, [customers, term]);
  const nav = useListNavigation(options.length);
  return (
    <Dialog title="Cliente da venda" onClose={onClose}>
      <input
        autoFocus
        value={term}
        onChange={(e) => { setTerm(e.target.value); nav.setActive(0); }}
        onKeyDown={(e) => {
          nav.onKeyDown(e);
          if (e.key === 'Enter') { e.preventDefault(); onPick(options[nav.active] ?? null); }
        }}
        placeholder="Nome, e-mail ou telefone"
        className="w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-lg outline-none focus:border-blue-500"
      />
      <ul className="mt-3 max-h-80 space-y-1 overflow-auto">
        {options.map((c, i) => (
          <li key={c?.id ?? 'consumidor'}>
            <button
              onMouseEnter={() => nav.setActive(i)}
              onClick={() => onPick(c)}
              className={`flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left ${i === nav.active ? 'bg-blue-600/25' : 'hover:bg-slate-800'}`}
            >
              <User className="h-4 w-4 text-slate-400" />
              <span className="flex-1">
                <span className="block font-semibold">{c?.nome ?? 'Consumidor final'}</span>
                <span className="block text-xs text-slate-400">{c ? c.email : 'Venda sem identificação do cliente'}</span>
              </span>
              {(c?.id ?? null) === (current?.id ?? null) && <span className="text-xs font-bold text-blue-300">atual</span>}
            </button>
          </li>
        ))}
      </ul>
    </Dialog>
  );
}

function VendaFinalizada({ concluida, onNova }: { concluida: VendaConcluida; onNova: () => void }) {
  const { pedido, troco, valorRecebido } = concluida.venda;
  const { finalizado, mensagem } = concluida.confirmacao;
  return (
    <div className="grid h-full place-items-center p-8 text-center">
      <div>
        <div role="status" className={`mx-auto mb-6 flex w-fit items-center gap-2 rounded-full px-5 py-2.5 text-lg font-bold ${finalizado ? 'bg-emerald-500/15 text-emerald-300' : 'bg-amber-500/15 text-amber-300'}`}>
          {finalizado ? <BadgeCheck className="h-6 w-6" /> : <TriangleAlert className="h-6 w-6" />}
          {mensagem}
        </div>
        <p className="text-sm font-bold uppercase tracking-widest text-emerald-400">Venda finalizada · {orderCode(pedido.id)}</p>
        <p className="mt-2 text-5xl font-extrabold tabular-nums">{money(pedido.total)}</p>
        <p className="mt-1 text-slate-400">
          {pedido.pagamento ? PAYMENT_LABEL[pedido.pagamento.formaPagamento] : ''}
          {pedido.pagamento?.formaPagamento === 'DINHEIRO' && ` · recebido ${money(valorRecebido)}`}
        </p>
        {troco > 0 && (
          <div className="mx-auto mt-6 rounded-2xl bg-amber-500/15 px-8 py-5 text-amber-300">
            <p className="text-sm font-bold uppercase tracking-wide">Troco</p>
            <p className="text-6xl font-extrabold tabular-nums">{money(troco)}</p>
          </div>
        )}
        <div className="mt-8 flex justify-center gap-3">
          <button onClick={() => window.print()} className="flex items-center gap-2 rounded-xl bg-slate-800 px-5 py-3 font-bold hover:bg-slate-700">
            <Printer className="h-5 w-5" />Imprimir cupom <kbd className="kbd">Ctrl+P</kbd>
          </button>
          <button onClick={onNova} className="rounded-xl bg-blue-600 px-5 py-3 font-bold text-white hover:bg-blue-500">
            Nova venda <kbd className="kbd">Enter</kbd>
          </button>
        </div>
        <p className="mt-4 text-sm text-slate-500">Ou passe o próximo produto no leitor.</p>
      </div>
    </div>
  );
}

/** Cupom não fiscal, visível apenas na impressão (bobina 80 mm). */
function Cupom({ concluida }: { concluida: VendaConcluida }) {
  const { pedido, troco, valorRecebido } = concluida.venda;
  return (
    <div className="pdv-cupom hidden bg-white font-mono text-[12px] leading-tight text-black print:block" style={{ width: '72mm' }}>
      <p className="text-center text-sm font-bold">SysVendas</p>
      <p className="text-center">CUPOM NÃO FISCAL</p>
      <p className="text-center">{orderCode(pedido.id)} · {formatDateTime(pedido.pagamento?.pagoEm ?? new Date().toISOString())}</p>
      <p>Cliente: {pedido.clienteNome}</p>
      {pedido.operadorNome && <p>Operador: {pedido.operadorNome} · {caixaLabel(pedido.numeroCaixa)}</p>}
      <hr className="my-1 border-dashed border-black" />
      {pedido.itens.map((item) => (
        <div key={item.id}>
          <p>{item.produtoNome}</p>
          <p className="flex justify-between"><span>{item.quantidade} x {money(item.precoUnitario)}</span><span>{money(item.subtotal)}</span></p>
        </div>
      ))}
      <hr className="my-1 border-dashed border-black" />
      <p className="flex justify-between"><span>Subtotal</span><span>{money(concluida.subtotal)}</span></p>
      {pedido.desconto > 0 && <p className="flex justify-between"><span>Desconto</span><span>-{money(pedido.desconto)}</span></p>}
      <p className="flex justify-between text-sm font-bold"><span>TOTAL</span><span>{money(pedido.total)}</span></p>
      {pedido.pagamento && <p className="flex justify-between"><span>{PAYMENT_LABEL[pedido.pagamento.formaPagamento]}</span><span>{money(valorRecebido)}</span></p>}
      {troco > 0 && <p className="flex justify-between"><span>Troco</span><span>{money(troco)}</span></p>}
      <hr className="my-1 border-dashed border-black" />
      <p className="text-center">Obrigado pela preferência!</p>
    </div>
  );
}
