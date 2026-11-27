import { Boxes, Lock } from 'lucide-react';
import { useState } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { ApiError } from '../api/api';
import { useAuth } from '../contexts/AuthContext';
import { isAdmin } from '../lib/auth';
import { errorMessage } from '../lib/format';

/** Entrada do sistema. Administradores vão para o painel; operadores de caixa, para o PDV. */
export function Login() {
  const { user, login } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const destino = (location.state as { from?: string } | null)?.from ?? '/';
  const [loginName, setLoginName] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState<string | null>(null);
  const [entrando, setEntrando] = useState(false);

  if (user) return <Navigate to={isAdmin(user) ? destino : '/pdv'} replace />;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setErro(null);
    setEntrando(true);
    try {
      const usuario = await login(loginName, senha);
      navigate(isAdmin(usuario) ? destino : '/pdv', { replace: true });
    } catch (err) {
      setErro(err instanceof ApiError && err.status === 0
        ? 'Sem conexão com o servidor.'
        : errorMessage(err, 'Não foi possível entrar.'));
      setSenha('');
    } finally {
      setEntrando(false);
    }
  };

  const field = 'mt-1 w-full rounded-xl border border-slate-300 bg-slate-50 px-4 py-3 text-base outline-none focus:border-blue-500 focus:bg-white';

  return (
    <div className="grid min-h-screen place-items-center bg-[#f8fafc] p-4">
      <form onSubmit={submit} className="w-full max-w-sm rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
        <div className="mb-7 flex items-center gap-3">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-blue-600 text-white"><Boxes className="h-5 w-5" /></span>
          <div>
            <h1 className="text-xl font-extrabold text-slate-950">SysVendas</h1>
            <p className="text-sm text-slate-500">Entre com seu usuário</p>
          </div>
        </div>

        <label htmlFor="login" className="text-sm font-semibold text-slate-700">Login</label>
        <input id="login" autoFocus required autoComplete="username" value={loginName} onChange={(e) => setLoginName(e.target.value)} className={`${field} mb-4 font-mono`} />

        <label htmlFor="senha" className="text-sm font-semibold text-slate-700">Senha</label>
        <input id="senha" type="password" required autoComplete="current-password" value={senha} onChange={(e) => setSenha(e.target.value)} className={field} />

        <div role="alert" className="mt-3 min-h-6 text-sm font-semibold text-rose-600">{erro}</div>

        <button type="submit" disabled={entrando} className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-slate-950 py-3 font-bold text-white hover:bg-slate-800 disabled:bg-slate-400">
          <Lock className="h-4 w-4" />{entrando ? 'Entrando…' : 'Entrar'}
        </button>
        <p className="mt-5 text-center text-xs text-slate-400">Acesso restrito a usuários cadastrados pela empresa.</p>
      </form>
    </div>
  );
}
