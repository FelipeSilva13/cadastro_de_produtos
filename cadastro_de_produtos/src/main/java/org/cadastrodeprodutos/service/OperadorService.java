package org.cadastrodeprodutos.service;

import java.util.List;
import java.util.Optional;

import org.cadastrodeprodutos.config.exception.CredenciaisInvalidasException;
import org.cadastrodeprodutos.dto.LoginOperadorRequest;
import org.cadastrodeprodutos.dto.OperadorRequest;
import org.cadastrodeprodutos.dto.OperadorResponse;
import org.cadastrodeprodutos.entity.Operador;
import org.cadastrodeprodutos.entity.PerfilUsuario;
import org.cadastrodeprodutos.repository.OperadorRepository;
import org.cadastrodeprodutos.repository.PedidoRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class OperadorService {

    static final int SENHA_MINIMA = 4;

    private final OperadorRepository operadorRepository;
    private final PedidoRepository pedidoRepository;
    private final SenhaHasher senhaHasher;

    public OperadorService(OperadorRepository operadorRepository, PedidoRepository pedidoRepository, SenhaHasher senhaHasher) {
        this.operadorRepository = operadorRepository;
        this.pedidoRepository = pedidoRepository;
        this.senhaHasher = senhaHasher;
    }

    @Transactional(readOnly = true)
    public List<OperadorResponse> listar() {
        return operadorRepository.findAllByOrderByNomeAsc().stream().map(OperadorService::toResponse).toList();
    }

    @Transactional(readOnly = true)
    public OperadorResponse buscarPorId(Integer id) {
        return toResponse(buscarEntidade(id));
    }

    @Transactional
    public OperadorResponse criar(OperadorRequest request) {
        validarLoginDisponivel(request.login(), null);
        validarSenha(request.senha());

        Operador operador = new Operador();
        operador.setNome(request.nome().trim());
        operador.setLogin(request.login().trim());
        operador.setSenhaHash(senhaHasher.hash(request.senha()));
        operador.setAtivo(request.ativo() == null || request.ativo());
        operador.setPerfil(request.perfil() == null ? PerfilUsuario.OPERADOR : request.perfil());
        return toResponse(operadorRepository.save(operador));
    }

    @Transactional
    public OperadorResponse atualizar(Integer id, OperadorRequest request) {
        Operador operador = buscarEntidade(id);
        validarLoginDisponivel(request.login(), id);

        operador.setNome(request.nome().trim());
        operador.setLogin(request.login().trim());
        if (request.senha() != null && !request.senha().isBlank()) {
            validarSenha(request.senha());
            operador.setSenhaHash(senhaHasher.hash(request.senha()));
        }
        boolean continuaAdminAtivo = (request.perfil() == null ? operador.getPerfil() : request.perfil()) == PerfilUsuario.ADMIN
                && (request.ativo() == null ? operador.isAtivo() : request.ativo());
        if (!continuaAdminAtivo) {
            garantirOutroAdministrador(operador);
        }
        if (request.ativo() != null) {
            operador.setAtivo(request.ativo());
        }
        if (request.perfil() != null) {
            operador.setPerfil(request.perfil());
        }
        return toResponse(operadorRepository.save(operador));
    }

    /** Operador com vendas registradas fica no historico: deve ser desativado, nao excluido. */
    @Transactional
    public void deletar(Integer id) {
        Operador operador = buscarEntidade(id);
        if (pedidoRepository.existsByOperadorId(id)) {
            throw new IllegalStateException("Operador possui vendas registradas; desative-o em vez de excluir");
        }
        garantirOutroAdministrador(operador);
        operadorRepository.delete(operador);
    }

    /** Confirma login e senha do operador ao entrar no caixa. */
    @Transactional(readOnly = true)
    public OperadorResponse autenticar(LoginOperadorRequest request) {
        Operador operador = operadorRepository.findByLoginIgnoreCase(request.login().trim())
                .filter(o -> senhaHasher.confere(request.senha(), o.getSenhaHash()))
                .orElseThrow(() -> new CredenciaisInvalidasException("Login ou senha invalidos"));
        if (!operador.isAtivo()) {
            throw new CredenciaisInvalidasException("Operador desativado; procure o gerente");
        }
        return toResponse(operador);
    }

    /** Usuario ativo, usado para validar o token a cada requisicao. */
    @Transactional(readOnly = true)
    public Optional<OperadorResponse> buscarAtivoPorId(Integer id) {
        return operadorRepository.findById(id).filter(Operador::isAtivo).map(OperadorService::toResponse);
    }

    /**
     * Garante que exista um administrador ativo (primeira execucao ou banco antigo).
     * Se o login ja existir, ele e promovido a ADMIN e reativado com a senha informada.
     * @return true se criou ou alterou algum usuario
     */
    @Transactional
    public boolean garantirAdministrador(String login, String nome, String senha) {
        if (operadorRepository.countByPerfilAndAtivoTrue(PerfilUsuario.ADMIN) > 0) {
            return false;
        }
        Operador admin = operadorRepository.findByLoginIgnoreCase(login).orElseGet(Operador::new);
        if (admin.getId() == null) {
            admin.setNome(nome);
            admin.setLogin(login);
        }
        admin.setSenhaHash(senhaHasher.hash(senha));
        admin.setPerfil(PerfilUsuario.ADMIN);
        admin.setAtivo(true);
        operadorRepository.save(admin);
        return true;
    }

    /** O sistema nunca pode ficar sem nenhum administrador ativo. */
    private void garantirOutroAdministrador(Operador alterado) {
        if (alterado.getPerfil() == PerfilUsuario.ADMIN && alterado.isAtivo()
                && operadorRepository.countByPerfilAndAtivoTrue(PerfilUsuario.ADMIN) <= 1) {
            throw new IllegalStateException("Este e o unico administrador ativo; cadastre outro administrador antes");
        }
    }

    /** Usado pelo PDV: so operadores ativos podem registrar vendas. */
    Operador buscarAtivo(Integer id) {
        Operador operador = buscarEntidade(id);
        if (!operador.isAtivo()) {
            throw new IllegalStateException("Operador desativado nao pode registrar vendas");
        }
        return operador;
    }

    private Operador buscarEntidade(Integer id) {
        return operadorRepository.findById(id).orElseThrow(() -> new IllegalArgumentException("Operador nao encontrado"));
    }

    private void validarLoginDisponivel(String login, Integer id) {
        operadorRepository.findByLoginIgnoreCase(login.trim())
                .filter(o -> !o.getId().equals(id))
                .ifPresent(o -> { throw new IllegalStateException("O login ja esta em uso"); });
    }

    private static void validarSenha(String senha) {
        if (senha == null || senha.length() < SENHA_MINIMA) {
            throw new IllegalStateException("A senha deve ter pelo menos " + SENHA_MINIMA + " caracteres");
        }
    }

    private static OperadorResponse toResponse(Operador o) {
        return new OperadorResponse(o.getId(), o.getNome(), o.getLogin(), o.isAtivo(), o.getPerfil(), o.getCreatedAt());
    }
}
