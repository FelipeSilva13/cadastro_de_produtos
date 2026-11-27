import { IdCard, Pencil, Plus, Power, Save, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { apiDelete, apiGet, apiPost, apiPut } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { errorMessage, formatDate } from '../lib/format';
import type { Operator, OperatorFormData, UserRole } from '../types/sales';

const blank: OperatorFormData = { nome: '', login: '', senha: '', ativo: true, perfil: 'OPERADOR' };

const PERFIL_LABEL: Record<UserRole, string> = { ADMIN: 'Administrador', OPERADOR: 'Operador de caixa' };
const SENHA_MINIMA = 4;

/** Cadastro dos usuários do sistema: administradores e operadores de caixa (PDV). */
export function Operators() {
  const [operators, setOperators] = useState<Operator[]>([]);
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState<Operator | 'novo' | null>(null);
  const [form, setForm] = useState<OperatorFormData>(blank);
  const [confirmacao, setConfirmacao] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () =>
    apiGet<Operator[]>('/operadores')
      .then(setOperators)
      .catch(() => toast.error('Não foi possível carregar os operadores.'))
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, []);

  const startNew = () => { setEditing('novo'); setForm(blank); setConfirmacao(''); };
  const startEdit = (op: Operator) => { setEditing(op); setForm({ nome: op.nome, login: op.login, senha: '', ativo: op.ativo, perfil: op.perfil }); setConfirmacao(''); };
  const close = () => { setEditing(null); setForm(blank); setConfirmacao(''); };

  const isNew = editing === 'novo';
  const senhaInformada = form.senha.length > 0;

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (isNew || senhaInformada) {
      if (form.senha.length < SENHA_MINIMA) return toast.error(`A senha deve ter pelo menos ${SENHA_MINIMA} caracteres.`);
      if (form.senha !== confirmacao) return toast.error('A confirmação não confere com a senha.');
    }
    setSaving(true);
    try {
      const payload = { ...form, login: form.login.trim(), nome: form.nome.trim() };
      if (isNew) {
        await apiPost<Operator>('/operadores', payload);
        toast.success(`Usuário ${payload.nome} cadastrado.`);
      } else if (editing) {
        await apiPut<Operator>(`/operadores/${editing.id}`, payload);
        toast.success('Usuário atualizado.');
      }
      close();
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível salvar o operador.'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (op: Operator) => {
    try {
      await apiPut<Operator>(`/operadores/${op.id}`, { nome: op.nome, login: op.login, senha: '', ativo: !op.ativo, perfil: op.perfil });
      toast.success(op.ativo ? `${op.nome} desativado: não poderá entrar no caixa.` : `${op.nome} reativado.`);
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível alterar o operador.'));
    }
  };

  const remove = async (op: Operator) => {
    if (!window.confirm(`Excluir o operador ${op.nome}? Esta ação não pode ser desfeita.`)) return;
    try {
      await apiDelete<void>(`/operadores/${op.id}`);
      toast.success('Operador excluído.');
      if (editing !== 'novo' && editing?.id === op.id) close();
      load();
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível excluir o operador.'));
    }
  };

  const field = 'mt-2 h-11 bg-slate-50';

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader
        title="Usuários"
        subtitle="Quem pode entrar no sistema: administradores acessam tudo; operadores de caixa, só o PDV"
        actionButton={<Button onClick={startNew} className="bg-slate-950"><Plus className="mr-1 h-4 w-4" />Novo usuário</Button>}
      />
      <main className="mx-auto grid max-w-[1440px] gap-6 px-5 pb-10 sm:px-8 lg:grid-cols-[1fr_420px]">
        <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
          {!loading && operators.length === 0 ? (
            <div className="p-12 text-center">
              <IdCard className="mx-auto mb-3 h-12 w-12 text-slate-300" />
              <p className="text-slate-600">Nenhum usuário cadastrado ainda.</p>
              <p className="mt-1 text-sm text-slate-500">Cadastre ao menos um para poder abrir o caixa.</p>
              <Button onClick={startNew} className="mt-5 bg-slate-950"><Plus className="mr-1 h-4 w-4" />Cadastrar usuário</Button>
            </div>
          ) : (
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase tracking-wide text-slate-500">
                <tr><th className="px-5 py-3">Nome</th><th className="px-5 py-3">Login</th><th className="px-5 py-3">Perfil</th><th className="px-5 py-3">Situação</th><th className="px-5 py-3">Desde</th><th className="w-36" /></tr>
              </thead>
              <tbody>
                {operators.map((op) => (
                  <tr key={op.id} className="border-t border-slate-100">
                    <td className="px-5 py-3 font-semibold text-slate-900">{op.nome}</td>
                    <td className="px-5 py-3 font-mono text-slate-600">{op.login}</td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${op.perfil === 'ADMIN' ? 'bg-violet-100 text-violet-800' : 'bg-blue-50 text-blue-700'}`}>
                        {PERFIL_LABEL[op.perfil]}
                      </span>
                    </td>
                    <td className="px-5 py-3">
                      <span className={`rounded-full px-2.5 py-1 text-xs font-semibold ${op.ativo ? 'bg-emerald-100 text-emerald-800' : 'bg-slate-200 text-slate-600'}`}>
                        {op.ativo ? 'Ativo' : 'Desativado'}
                      </span>
                    </td>
                    <td className="px-5 py-3 text-slate-500">{formatDate(op.createdAt)}</td>
                    <td className="px-3 py-2">
                      <div className="flex justify-end gap-1">
                        <IconButton label="Editar" onClick={() => startEdit(op)}><Pencil className="h-4 w-4" /></IconButton>
                        <IconButton label={op.ativo ? 'Desativar' : 'Reativar'} onClick={() => toggleActive(op)}><Power className="h-4 w-4" /></IconButton>
                        <IconButton label="Excluir" danger onClick={() => remove(op)}><Trash2 className="h-4 w-4" /></IconButton>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {editing && (
          <form onSubmit={submit} className="h-fit space-y-5 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-bold text-slate-950">{isNew ? 'Novo usuário' : `Editar ${editing.nome}`}</h2>
              <button type="button" onClick={close} aria-label="Fechar" className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"><X className="h-5 w-5" /></button>
            </div>
            <div>
              <Label htmlFor="op-nome">Nome *</Label>
              <Input id="op-nome" required maxLength={80} autoFocus value={form.nome} onChange={(e) => setForm({ ...form, nome: e.target.value })} placeholder="Ana Souza" className={field} />
            </div>
            <div>
              <Label htmlFor="op-login">Login *</Label>
              <Input
                id="op-login" required minLength={3} maxLength={40} pattern="[A-Za-z0-9._\-]+" autoComplete="off"
                value={form.login} onChange={(e) => setForm({ ...form, login: e.target.value })}
                placeholder="ana.souza" className={`${field} font-mono`}
              />
              <p className="mt-1 text-xs text-slate-500">Letras, números, ponto, hífen e sublinhado.</p>
            </div>
            <div>
              <Label htmlFor="op-perfil">Perfil *</Label>
              <select
                id="op-perfil" value={form.perfil} onChange={(e) => setForm({ ...form, perfil: e.target.value as UserRole })}
                className="mt-2 h-11 w-full rounded-md border border-slate-200 bg-slate-50 px-3"
              >
                <option value="OPERADOR">Operador de caixa — só o PDV</option>
                <option value="ADMIN">Administrador — acesso completo</option>
              </select>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <Label htmlFor="op-senha">{isNew ? 'Senha *' : 'Nova senha'}</Label>
                <Input id="op-senha" type="password" autoComplete="new-password" required={isNew} value={form.senha} onChange={(e) => setForm({ ...form, senha: e.target.value })} placeholder={isNew ? `mín. ${SENHA_MINIMA} caracteres` : 'manter atual'} className={field} />
              </div>
              <div>
                <Label htmlFor="op-confirmacao">Confirmar senha</Label>
                <Input id="op-confirmacao" type="password" autoComplete="new-password" required={isNew || senhaInformada} value={confirmacao} onChange={(e) => setConfirmacao(e.target.value)} className={field} />
              </div>
            </div>
            {(isNew || senhaInformada) && confirmacao && form.senha !== confirmacao && <p className="text-sm font-medium text-rose-600">As senhas não conferem.</p>}
            <label className="flex items-center gap-3 text-sm font-medium text-slate-700">
              <input type="checkbox" checked={form.ativo} onChange={(e) => setForm({ ...form, ativo: e.target.checked })} className="h-4 w-4" />
              Ativo (pode entrar no sistema)
            </label>
            <div className="flex gap-3 pt-1">
              <Button type="submit" disabled={saving} className="bg-slate-950"><Save className="mr-2 h-4 w-4" />{saving ? 'Salvando...' : 'Salvar usuário'}</Button>
              <Button type="button" variant="outline" onClick={close}>Cancelar</Button>
            </div>
          </form>
        )}
      </main>
    </div>
  );
}

function IconButton({ label, onClick, danger, children }: { label: string; onClick: () => void; danger?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" title={label} aria-label={label} onClick={onClick} className={`rounded-lg p-2 text-slate-500 ${danger ? 'hover:bg-rose-50 hover:text-rose-600' : 'hover:bg-slate-100 hover:text-slate-900'}`}>
      {children}
    </button>
  );
}
