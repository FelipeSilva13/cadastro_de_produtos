import { ArrowLeft, Save } from 'lucide-react';
import { useEffect, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { toast } from 'sonner';
import { apiGet, apiPost, apiPut } from '../api/api';
import { PageHeader } from '../components/PageHeader';
import { Button } from '../components/ui/button';
import { Input } from '../components/ui/input';
import { Label } from '../components/ui/label';
import { errorMessage } from '../lib/format';
import type { Customer, CustomerFormData } from '../types/sales';

const blank: CustomerFormData = { nome: '', email: '', telefone: '', endereco: '' };

/** Cadastro simples de cliente; com :id na rota funciona como edição. */
export function CustomerForm() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [form, setForm] = useState<CustomerFormData>(blank);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    apiGet<Customer>(`/clientes/${id}`)
      .then((c) => setForm({ nome: c.nome, email: c.email, telefone: c.telefone ?? '', endereco: c.endereco ?? '' }))
      .catch(() => toast.error('Cliente não encontrado.'));
  }, [id]);

  const set = (field: keyof CustomerFormData) => (event: React.ChangeEvent<HTMLInputElement>) =>
    setForm({ ...form, [field]: event.target.value });

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    try {
      const saved = id
        ? await apiPut<Customer>(`/clientes/${id}`, form)
        : await apiPost<Customer>('/clientes', form);
      toast.success(id ? 'Cliente atualizado.' : 'Cliente cadastrado.');
      navigate(`/clientes/${saved.id}`);
    } catch (err) {
      toast.error(errorMessage(err, 'Não foi possível salvar o cliente. Verifique se o e-mail já está em uso.'));
    } finally {
      setSaving(false);
    }
  };

  const field = 'mt-2 h-11 bg-slate-50';

  return (
    <div className="min-h-screen bg-[#f8fafc]">
      <PageHeader title={id ? 'Editar cliente' : 'Novo cliente'} />
      <main className="mx-auto max-w-[760px] px-5 pb-10">
        <button onClick={() => navigate(-1)} className="mb-5 flex items-center gap-2 text-sm font-medium text-slate-600 hover:text-slate-950"><ArrowLeft className="h-4 w-4" />Voltar</button>
        <form onSubmit={submit} className="space-y-5 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
          <div><Label htmlFor="nome">Nome *</Label><Input id="nome" required maxLength={80} value={form.nome} onChange={set('nome')} placeholder="João Silva" className={field} /></div>
          <div className="grid gap-5 md:grid-cols-2">
            <div><Label htmlFor="email">E-mail *</Label><Input id="email" required type="email" maxLength={120} value={form.email} onChange={set('email')} placeholder="joao@email.com" className={field} /></div>
            <div><Label htmlFor="telefone">Telefone</Label><Input id="telefone" maxLength={30} value={form.telefone} onChange={set('telefone')} placeholder="(11) 99999-9999" className={field} /></div>
          </div>
          <div><Label htmlFor="endereco">Endereço</Label><Input id="endereco" maxLength={250} value={form.endereco} onChange={set('endereco')} placeholder="Rua das Flores, 123 - São Paulo/SP" className={field} /></div>
          <div className="flex gap-3 pt-2">
            <Button type="submit" disabled={saving} className="bg-slate-950"><Save className="mr-2 h-4 w-4" />{saving ? 'Salvando...' : 'Salvar cliente'}</Button>
            <Button type="button" variant="outline" onClick={() => navigate(-1)}>Cancelar</Button>
          </div>
        </form>
      </main>
    </div>
  );
}
