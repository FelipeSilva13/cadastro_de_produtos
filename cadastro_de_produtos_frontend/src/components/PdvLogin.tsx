import { ArrowLeft, Lock, ShoppingBasket } from 'lucide-react';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { errorMessage } from '../lib/format';
import { readCaixaNumber } from '../lib/pdv';
import type { Operator } from '../types/sales';

/** Tela de entrada no caixa: o operador confirma login e senha antes de vender. */
export function PdvLogin({ onLogin, loginAtual }: {
  onLogin: (operador: Operator, numeroCaixa: number) => void;
  /** Usuário já logado no sistema: só precisa confirmar a senha. */
  loginAtual?: string;
}) {
  const auth = useAuth();
  const navigate = useNavigate();
  const [caixa, setCaixa] = useState(() => String(readCaixaNumber()));
  const [login, setLogin] = useState(loginAtual ?? '');
  const [outroUsuario, setOutroUsuario] = useState(!loginAtual);
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErro(null);
    const numeroCaixa = Number(caixa);
    if (!Number.isInteger(numeroCaixa) || numeroCaixa < 1 || numeroCaixa > 99) {
      setErro('Informe o número do caixa (1 a 99).');
      return;
    }
    setEntrando(true);
    try {
      const operador = await auth.login(login, senha);
      onLogin(operador, numeroCaixa);
    } catch (err) {
      setErro(err instanceof ApiError && err.status === 0
        ? 'Sem conexão com o servidor.'
        : errorMessage(err, 'Não foi possível entrar no caixa.'));
      setSenha('');
    } finally {
      setEntrando(false);
    }
  };

  return (
    <div className="grid min-h-screen place-items-center bg-slate-950 p-4 text-slate-100">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-800 bg-slate-900 p-8 shadow-2xl">
        <div className="mb-6 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600"><ShoppingBasket className="h-5 w-5" /></span>
          <div>
            <h1 className="text-xl font-bold">Abrir caixa</h1>
            <p className="text-sm text-slate-400">Confirme seu usuário para iniciar</p>
          </div>
        </div>

        <label htmlFor="pdv-caixa" className="text-sm font-semibold text-slate-300">Número do caixa</label>
        <input
          id="pdv-caixa" required inputMode="numeric" value={caixa}
          onChange={(e) => setCaixa(e.target.value.replace(/\D/g, '').slice(0, 2))}
          className="mt-1 mb-4 block w-24 rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-center font-mono text-lg outline-none focus:border-blue-500"
        />
        <label htmlFor="pdv-login" className="text-sm font-semibold text-slate-300">Login</label>
        <input
          id="pdv-login" autoFocus={outroUsuario} required autoComplete="username" value={login}
          readOnly={!outroUsuario}
          onChange={(e) => setLogin(e.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 font-mono text-lg outline-none read-only:opacity-70 focus:border-blue-500"
        />
        <div className="mb-4 mt-1 min-h-5 text-right text-xs">
          {!outroUsuario && (
            <button type="button" onClick={() => { setOutroUsuario(true); setLogin(''); }} className="text-blue-300 hover:text-blue-200">
              Entrar com outro usuário
            </button>
          )}
        </div>
        <label htmlFor="pdv-senha" className="text-sm font-semibold text-slate-300">Senha</label>
        <input
          id="pdv-senha" type="password" required autoFocus={!outroUsuario} autoComplete="current-password" value={senha}
          onChange={(e) => setSenha(e.target.value)}
          className="mt-1 w-full rounded-xl border-2 border-slate-700 bg-slate-950 px-4 py-3 text-lg outline-none focus:border-blue-500"
        />

        <div role="alert" className="mt-3 min-h-6 text-sm font-semibold text-rose-400">{erro}</div>

        <button type="submit" disabled={entrando} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 py-3.5 text-lg font-bold text-white hover:bg-emerald-500 disabled:bg-slate-700">
          <Lock className="h-5 w-5" />{entrando ? 'Confirmando…' : 'Entrar no caixa'}
        </button>

        <div className="mt-6 flex justify-between text-sm">
          <button
            type="button"
            onClick={() => { auth.logout(); navigate('/login'); }}
            className="flex items-center gap-1 text-slate-400 hover:text-white"
          >
            <ArrowLeft className="h-4 w-4" />Sair
          </button>

        </div>
      </form>
    </div>
  );
}
