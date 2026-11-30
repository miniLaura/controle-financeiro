import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import {
  getAuth, createUserWithEmailAndPassword, signInWithEmailAndPassword,
  signOut, onAuthStateChanged, updateProfile, EmailAuthProvider,
  reauthenticateWithCredential, updatePassword,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-auth.js";
import {
  getFirestore, collection, addDoc, deleteDoc, updateDoc,
  doc, onSnapshot, query, orderBy, getDocs, limit, startAfter,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.0/firebase-firestore.js";

'use strict';

const firebaseConfig = {
  apiKey: "AIzaSyBqoGraJXoKHXQZKD_M1N9AtoZNYkDs390",
  authDomain: "controle-financeiro-27322.firebaseapp.com",
  projectId: "controle-financeiro-27322",
  storageBucket: "controle-financeiro-27322.firebasestorage.app",
  messagingSenderId: "7208831581",
  appId: "1:7208831581:web:cd8d4aaf81ca5fd6ad1bb4"
};

const app  = initializeApp(firebaseConfig);
const auth = getAuth(app);
const db   = getFirestore(app);

const MESES_POR_PAGINA = 12;
let requisicaoMeses = 0;

const estado = {
  usuarioAtual:         null,
  mesAtualId:           null,
  mesAtualNome:         null,
  transacoes:           [],
  mesesCarregados:      [],
  ultimoDocMes:         null,
  temMaisMeses:         false,
  totalMesesCarregados: 0,
  unsubTransacoes:      null,
  unsubMeses:           null,
  unsubListenersMeses:  {},
  transacaoAbatendo:    null,
  transacaoEditando:    null,
  mesesDisponiveis:     [],
  mesesArquivados:      [],
  gruposArquivados:     false,
  gruposSelecionados:   new Set(),
  notas:                [],
  notaEditandoId:       null,
  notasEscopo:          'usuario',
  notasGrupoId:         null,
  requisicaoNotas:      0,
  lancamentosSelecionados: new Set(),
  lancamentosArquivados: false,
  buscaMeses:           '',
  mesesResultadosBusca: null,
  logsPagina:           [],
  historicoGlobal:      false,
};

const el = {
  telaAuth:        document.getElementById('tela-auth'),
  telaMeses:       document.getElementById('tela-meses'),
  telaLancamentos: document.getElementById('tela-lancamentos'),
  formLogin:       document.getElementById('form-login'),
  formCadastro:    document.getElementById('form-cadastro'),
  loginEmail:      document.getElementById('login-email'),
  loginSenha:      document.getElementById('login-senha'),
  erroLogin:       document.getElementById('erro-login'),
  cadastroNome:    document.getElementById('cadastro-nome'),
  cadastroEmail:   document.getElementById('cadastro-email'),
  cadastroSenha:   document.getElementById('cadastro-senha'),
  erroCadastro:    document.getElementById('erro-cadastro'),
  usuarioNome:     document.getElementById('usuario-nome'),
  usuarioNome2:    document.getElementById('usuario-nome-2'),
  modalConfiguracoes: document.getElementById('modal-configuracoes'),
  nomeUsuario:     document.getElementById('nome-usuario'),
  erroNomeUsuario: document.getElementById('erro-nome-usuario'),
  sucessoNomeUsuario: document.getElementById('sucesso-nome-usuario'),
  formAlterarSenha: document.getElementById('form-alterar-senha'),
  senhaAtual:      document.getElementById('senha-atual'),
  novaSenha:       document.getElementById('nova-senha'),
  confirmarNovaSenha: document.getElementById('confirmar-nova-senha'),
  erroAlterarSenha: document.getElementById('erro-alterar-senha'),
  sucessoAlterarSenha: document.getElementById('sucesso-alterar-senha'),
  formNovoMes:     document.getElementById('form-novo-mes'),
  nomeMes:         document.getElementById('nome-mes'),
  buscaMeses:      document.getElementById('busca-meses'),
  gridMeses:       document.getElementById('grid-meses'),
  btnVerMais:      document.getElementById('btn-ver-mais'),
  acoesGruposSelecionados: document.getElementById('acoes-grupos-selecionados'),
  contadorGruposSelecionados: document.getElementById('contador-grupos-selecionados'),
  painelNotas:       document.getElementById('painel-notas'),
  modalNota:         document.getElementById('modal-nota'),
  tituloModalNota:   document.getElementById('titulo-modal-nota'),
  formNota:          document.getElementById('form-nota'),
  tituloNota:        document.getElementById('titulo-nota'),
  textoNota:         document.getElementById('texto-nota'),
  erroNotas:         document.getElementById('erro-notas'),
  listaNotas:        document.getElementById('lista-notas'),
  btnSalvarNota:     document.getElementById('btn-salvar-nota'),
  acoesLancamentosSelecionados: document.getElementById('acoes-lancamentos-selecionados'),
  contadorLancamentosSelecionados: document.getElementById('contador-lancamentos-selecionados'),
  filtrosLancamentos: document.querySelector('.filtros-historico'),
  painelNotasGrupo: document.getElementById('painel-notas-grupo'),
  listaNotasGrupo: document.getElementById('lista-notas-grupo'),
  tituloMesAtual:  document.getElementById('titulo-mes-atual'),
  formTransacao:   document.getElementById('formulario-transacao'),
  descricao:       document.getElementById('descricao'),
  valor:           document.getElementById('valor'),
  lista:           document.getElementById('lista-transacoes'),
  saldoTotal:      document.getElementById('saldo-total'),
  totalEntradas:   document.getElementById('total-entradas'),
  totalSaidas:     document.getElementById('total-saidas'),
  cardSaldo:       document.getElementById('card-saldo'),
  modalAbatimento: document.getElementById('modal-abatimento'),
  modalInfo:       document.getElementById('modal-info-transacao'),
  valorAbatimento: document.getElementById('valor-abatimento'),
  descAbatimento:  document.getElementById('descricao-abatimento'),
  erroAbatimento:  document.getElementById('erro-abatimento'),
  modalHistorico:  document.getElementById('modal-historico'),
  modalMultiMes:   document.getElementById('modal-multi-mes'),
  listaMultiMes:   document.getElementById('lista-multi-mes'),
  erroMultiMes:    document.getElementById('erro-multi-mes'),
  descMultiMes:    document.getElementById('desc-multi-mes'),
  valorMultiMes:   document.getElementById('valor-multi-mes'),
  modalEdicao:     document.getElementById('modal-edicao'),
  editDescricao:   document.getElementById('edit-descricao'),
  editValor:       document.getElementById('edit-valor'),
  erroEdicao:      document.getElementById('erro-edicao'),
  modalHistoricoAtiv: document.getElementById('modal-historico-atividades'),
  listaLogs:          document.getElementById('lista-logs'),
  buscaTransacoes: document.getElementById('busca-transacoes'),
  dataInicioTransacoes: document.getElementById('data-inicio-transacoes'),
  dataFimTransacoes: document.getElementById('data-fim-transacoes'),
  buscaAtividades: document.getElementById('busca-atividades'),
  dataInicioAtividades: document.getElementById('data-inicio-atividades'),
  dataFimAtividades: document.getElementById('data-fim-atividades'),
  modalCalculadora: document.getElementById('modal-calculadora'),
  calculadoraExpressao: document.getElementById('calculadora-expressao'),
  erroCalculadora: document.getElementById('erro-calculadora'),
};

function fmt(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function escaparHtml(valor) {
  return String(valor).replace(/[&<>"']/g, caractere => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[caractere]);
}

function dataDaTransacao(valor) {
  if (!valor) return null;
  const data = typeof valor.toDate === 'function' ? valor.toDate() : new Date(valor);
  return Number.isNaN(data.getTime()) ? null : data;
}

function dataLocalISO(data) {
  if (!data) return '';
  const ano = data.getFullYear();
  const mes = String(data.getMonth() + 1).padStart(2, '0');
  const dia = String(data.getDate()).padStart(2, '0');
  return `${ano}-${mes}-${dia}`;
}

function dentroDoPeriodo(data, inicio, fim) {
  const dataISO = dataLocalISO(data);
  return Boolean(dataISO) && (!inicio || dataISO >= inicio) && (!fim || dataISO <= fim);
}

function aplicarTema(tema) {
  document.body.dataset.tema = tema;
  localStorage.setItem('tema-controle-financeiro', tema);
  document.querySelectorAll('.botao-tema').forEach(botao => {
    botao.textContent = tema === 'claro' ? '☾ Modo escuro' : '☀ Modo claro';
  });
}

window.alternarTema = function() {
  aplicarTema(document.body.dataset.tema === 'claro' ? 'escuro' : 'claro');
};

aplicarTema(localStorage.getItem('tema-controle-financeiro') === 'claro' ? 'claro' : 'escuro');

let campoCalculadoraAtual = null;

window.abrirCalculadora = function(campoId) {
  campoCalculadoraAtual = document.getElementById(campoId);
  el.calculadoraExpressao.value = campoCalculadoraAtual.value || '';
  el.erroCalculadora.textContent = '';
  el.modalCalculadora.classList.remove('modal-overlay--escondida');
  setTimeout(() => el.calculadoraExpressao.focus(), 50);
};

window.fecharCalculadora = function() {
  el.modalCalculadora.classList.add('modal-overlay--escondida');
  campoCalculadoraAtual = null;
};

window.usarTeclaCalculadora = function(tecla) {
  el.calculadoraExpressao.value += tecla;
  el.calculadoraExpressao.focus();
};

window.limparCalculadora = function() {
  el.calculadoraExpressao.value = '';
  el.erroCalculadora.textContent = '';
  el.calculadoraExpressao.focus();
};

window.calcularNaCalculadora = function() {
  el.erroCalculadora.textContent = '';
  try {
    el.calculadoraExpressao.value = calcularExpressao(el.calculadoraExpressao.value).toFixed(2);
  } catch (erro) {
    el.erroCalculadora.textContent = erro.message;
  }
};

el.calculadoraExpressao.addEventListener('keydown', (evento) => {
  if (evento.key === 'Enter') {
    evento.preventDefault();
    window.calcularNaCalculadora();
  }
});

function calcularExpressao(expressao) {
  const normalizada = expressao.replace(/\s+/g, '').replace(/,/g, '.');
  const tokens = normalizada.match(/(?:\d+(?:\.\d*)?|\.\d+|[()+\-*/])/g) || [];
  if (!normalizada || tokens.join('') !== normalizada) throw new Error('Expressão inválida.');
  let posicao = 0;
  const primario = () => {
    const token = tokens[posicao++];
    if (token === '+' || token === '-') {
      const valor = primario();
      return token === '-' ? -valor : valor;
    }
    if (token === '(') {
      const valor = soma();
      if (tokens[posicao++] !== ')') throw new Error('Parênteses incompletos.');
      return valor;
    }
    if (token === undefined || !/^(?:\d+(?:\.\d*)?|\.\d+)$/.test(token)) {
      throw new Error('Expressão inválida.');
    }
    return Number(token);
  };
  const produto = () => {
    let valor = primario();
    while (tokens[posicao] === '*' || tokens[posicao] === '/') {
      const operacao = tokens[posicao++];
      const proximo = primario();
      valor = operacao === '*' ? valor * proximo : valor / proximo;
    }
    return valor;
  };
  const soma = () => {
    let valor = produto();
    while (tokens[posicao] === '+' || tokens[posicao] === '-') {
      const operacao = tokens[posicao++];
      const proximo = produto();
      valor = operacao === '+' ? valor + proximo : valor - proximo;
    }
    return valor;
  };
  const resultado = soma();
  if (posicao !== tokens.length || !Number.isFinite(resultado)) {
    throw new Error('Confira a expressão e tente novamente.');
  }
  return resultado;
}

window.confirmarCalculadora = function() {
  if (!campoCalculadoraAtual) return;
  try {
    const resultado = calcularExpressao(el.calculadoraExpressao.value);
    campoCalculadoraAtual.value = resultado.toFixed(2);
    campoCalculadoraAtual.dispatchEvent(new Event('input', { bubbles: true }));
    fecharCalculadora();
  } catch (erro) {
    el.erroCalculadora.textContent = erro.message;
  }
};

function traduzirErro(codigo) {
  const erros = {
    'auth/invalid-email':        'E-mail inválido.',
    'auth/user-not-found':       'Usuário não encontrado.',
    'auth/wrong-password':       'Senha incorreta.',
    'auth/email-already-in-use': 'Este e-mail já está cadastrado.',
    'auth/weak-password':        'Senha deve ter pelo menos 6 caracteres.',
    'auth/too-many-requests':    'Muitas tentativas. Aguarde.',
    'auth/invalid-credential':   'E-mail ou senha incorretos.',
    'auth/requires-recent-login': 'Faça login novamente antes de alterar sua senha.',
    'auth/user-mismatch':        'A senha atual não confere com esta conta.',
  };
  return erros[codigo] || 'Erro inesperado. Tente novamente.';
}

function setCarregando(btnId, carregando, textoOriginal) {
  const btn = document.getElementById(btnId);
  if (!btn) return;
  btn.disabled = carregando;
  btn.classList.toggle('botao-primario--carregando', carregando);
  btn.textContent = carregando ? 'Aguarde...' : textoOriginal;
}

function mostrarTela(id) {
  ['tela-auth', 'tela-meses', 'tela-lancamentos'].forEach(t => {
    document.getElementById(t).classList.toggle('tela--escondida', t !== id);
  });
}

window.abrirConfiguracoes = function() {
  const nome = estado.usuarioAtual?.displayName || '';
  el.nomeUsuario.value = nome;
  el.erroNomeUsuario.textContent = '';
  el.sucessoNomeUsuario.textContent = '';
  el.erroAlterarSenha.textContent = '';
  el.sucessoAlterarSenha.textContent = '';
  el.formAlterarSenha.reset();
  el.modalConfiguracoes.classList.remove('modal-overlay--escondida');
};

window.fecharConfiguracoes = function() {
  el.modalConfiguracoes.classList.add('modal-overlay--escondida');
  el.erroNomeUsuario.textContent = '';
  el.sucessoNomeUsuario.textContent = '';
  el.erroAlterarSenha.textContent = '';
  el.sucessoAlterarSenha.textContent = '';
  el.formAlterarSenha.reset();
};

document.getElementById('form-nome-usuario').addEventListener('submit', async (e) => {
  e.preventDefault();
  el.erroNomeUsuario.textContent = '';
  el.sucessoNomeUsuario.textContent = '';
  const nome = el.nomeUsuario.value.trim();
  if (!nome) {
    el.erroNomeUsuario.textContent = 'Informe seu nome.';
    return;
  }
  const usuario = estado.usuarioAtual;
  if (!usuario) {
    el.erroNomeUsuario.textContent = 'Faça login novamente para alterar seu nome.';
    return;
  }
  setCarregando('btn-salvar-nome-usuario', true, 'Salvar nome');
  try {
    await updateProfile(usuario, { displayName: nome });
    estado.usuarioAtual = auth.currentUser || usuario;
    el.usuarioNome.textContent = nome;
    el.usuarioNome2.textContent = nome;
    el.sucessoNomeUsuario.textContent = 'Nome atualizado com sucesso.';
  } catch (erro) {
    console.error('Não foi possível atualizar o nome do usuário.', erro);
    el.erroNomeUsuario.textContent = traduzirErro(erro.code);
  } finally {
    setCarregando('btn-salvar-nome-usuario', false, 'Salvar nome');
  }
});

el.formAlterarSenha.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.erroAlterarSenha.textContent = '';
  el.sucessoAlterarSenha.textContent = '';
  const senhaAtual = el.senhaAtual.value;
  const novaSenha = el.novaSenha.value;
  const confirmarSenha = el.confirmarNovaSenha.value;
  if (!senhaAtual || !novaSenha || !confirmarSenha) {
    el.erroAlterarSenha.textContent = 'Preencha todos os campos de senha.';
    return;
  }
  if (novaSenha.length < 6) {
    el.erroAlterarSenha.textContent = 'A nova senha deve ter pelo menos 6 caracteres.';
    return;
  }
  if (novaSenha !== confirmarSenha) {
    el.erroAlterarSenha.textContent = 'A confirmação da nova senha não confere.';
    return;
  }
  if (novaSenha === senhaAtual) {
    el.erroAlterarSenha.textContent = 'A nova senha deve ser diferente da senha atual.';
    return;
  }
  const usuario = estado.usuarioAtual;
  if (!usuario?.email) {
    el.erroAlterarSenha.textContent = 'Não foi possível confirmar a conta. Faça login novamente.';
    return;
  }
  setCarregando('btn-alterar-senha', true, 'Alterar senha');
  try {
    const credencial = EmailAuthProvider.credential(usuario.email, senhaAtual);
    await reauthenticateWithCredential(usuario, credencial);
    await updatePassword(usuario, novaSenha);
    el.formAlterarSenha.reset();
    el.sucessoAlterarSenha.textContent = 'Senha alterada com sucesso.';
  } catch (erro) {
    console.error('Não foi possível alterar a senha.', erro);
    el.erroAlterarSenha.textContent = ['auth/invalid-credential', 'auth/wrong-password'].includes(erro.code)
      ? 'A senha atual está incorreta.'
      : traduzirErro(erro.code);
  } finally {
    setCarregando('btn-alterar-senha', false, 'Alterar senha');
  }
});

window.trocarAba = function(aba) {
  document.getElementById('aba-login').classList.toggle('auth-aba--ativa', aba === 'login');
  document.getElementById('aba-cadastro').classList.toggle('auth-aba--ativa', aba === 'cadastro');
  document.getElementById('form-login').classList.toggle('auth-form--escondido', aba !== 'login');
  document.getElementById('form-cadastro').classList.toggle('auth-form--escondido', aba !== 'cadastro');
  el.erroLogin.textContent    = '';
  el.erroCadastro.textContent = '';
};

el.formLogin.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.erroLogin.textContent = '';
  setCarregando('btn-login', true, 'Entrar');
  try {
    await signInWithEmailAndPassword(auth, el.loginEmail.value.trim(), el.loginSenha.value);
  } catch (err) {
    el.erroLogin.textContent = traduzirErro(err.code);
    setCarregando('btn-login', false, 'Entrar');
  }
});

el.formCadastro.addEventListener('submit', async (e) => {
  e.preventDefault();
  el.erroCadastro.textContent = '';
  const nome  = el.cadastroNome.value.trim();
  const email = el.cadastroEmail.value.trim();
  const senha = el.cadastroSenha.value;
  if (!nome) { el.erroCadastro.textContent = 'Informe seu nome.'; return; }
  setCarregando('btn-cadastro', true, 'Criar conta');
  try {
    const cred = await createUserWithEmailAndPassword(auth, email, senha);
    await updateProfile(cred.user, { displayName: nome });
  } catch (err) {
    el.erroCadastro.textContent = traduzirErro(err.code);
    setCarregando('btn-cadastro', false, 'Criar conta');
  }
});

window.sair = async function() {
  cancelarTodosListeners();
  await signOut(auth);
};

function cancelarTodosListeners() {
  requisicaoMeses++;
  if (estado.unsubTransacoes) { estado.unsubTransacoes(); estado.unsubTransacoes = null; }
  if (estado.unsubMeses)      { estado.unsubMeses();      estado.unsubMeses = null; }
  Object.values(estado.unsubListenersMeses).forEach(fn => fn());
  estado.unsubListenersMeses = {};
  estado.transacoes          = [];
  estado.mesesCarregados     = [];
  estado.ultimoDocMes        = null;
}

const colMeses       = (uid)                     => collection(db, 'usuarios', uid, 'meses');
const colTransacoes  = (uid, mesId)              => collection(db, 'usuarios', uid, 'meses', mesId, 'transacoes');
const colAbatimentos = (uid, mesId, transacaoId) => collection(db, 'usuarios', uid, 'meses', mesId, 'transacoes', transacaoId, 'abatimentos');
const colLogs        = (uid, mesId)              => collection(db, 'usuarios', uid, 'meses', mesId, 'logs');
const docMes         = (uid, mesId)              => doc(db, 'usuarios', uid, 'meses', mesId);
const colNotas       = (uid, escopo, mesId)      => escopo === 'grupo'
  ? collection(db, 'usuarios', uid, 'meses', mesId, 'notas')
  : collection(db, 'usuarios', uid, 'notas');

function docNota(uid, notaId) {
  return doc(colNotas(uid, estado.notasEscopo, estado.notasGrupoId), notaId);
}

async function registrarLog(uid, mesId, acao, dados) {
  await addDoc(colLogs(uid, mesId), {
    acao,
    descricao: dados.descricao || '',
    valor:     dados.valor     || null,
    extra:     dados.extra     || null,
    criadoEm: new Date().toISOString(),
  });
}

async function migrarMesesSemTimestamp(uid, docs) {
  const semTimestamp = docs.filter(d => !d.data().ultimaEdicao);
  if (semTimestamp.length === 0) return;
  await Promise.all(
    semTimestamp.map(d =>
      updateDoc(doc(db, 'usuarios', uid, 'meses', d.id), { ultimaEdicao: serverTimestamp() })
    )
  );
}

function escutarMeses(uid) {
  const sessao = ++requisicaoMeses;
  if (estado.unsubMeses) estado.unsubMeses();
  estado.mesesCarregados      = [];
  estado.mesesArquivados      = [];
  estado.gruposSelecionados.clear();
  estado.lancamentosSelecionados.clear();
  estado.ultimoDocMes        = null;
  estado.temMaisMeses         = false;
  estado.totalMesesCarregados = 0;

  getDocs(colMeses(uid)).then(async (snapTodos) => {
    if (sessao !== requisicaoMeses) return;
    await migrarMesesSemTimestamp(uid, snapTodos.docs);
    if (sessao !== requisicaoMeses) return;
    const q = query(colMeses(uid), orderBy('ultimaEdicao', 'desc'), limit(MESES_POR_PAGINA));
    estado.unsubMeses = onSnapshot(q, async (snapshot) => {
      const requisicao = ++requisicaoMeses;
      const resultado = await completarPaginaMeses(uid, snapshot.docs, requisicao);
      if (!resultado || requisicao !== requisicaoMeses) return;
      estado.mesesCarregados  = resultado.docs.map(d => ({ id: d.id, ...d.data() }));
      estado.ultimoDocMes     = resultado.docs[resultado.docs.length - 1] || null;
      estado.mesesDisponiveis = estado.mesesCarregados.filter(mes => mes.arquivado !== true);
      if (estado.mesesResultadosBusca) {
        const mesesAtuais = new Map(estado.mesesCarregados.map(mes => [mes.id, mes]));
        estado.mesesResultadosBusca = estado.mesesResultadosBusca.map(mes => mesesAtuais.get(mes.id) || mes);
      }
      renderizarGridMeses();
      atualizarBotaoVerMais(resultado.qtdUltimaPagina);
    });
  }).catch(erro => {
    if (sessao !== requisicaoMeses) return;
    console.error('Não foi possível carregar os grupos.', erro);
    el.gridMeses.innerHTML = '<p class="lista-transacoes__vazia">Não foi possível carregar os grupos. Tente novamente.</p>';
  });
}

async function completarPaginaMeses(uid, documentosIniciais, requisicao) {
  const docs = [...documentosIniciais];
  let qtdUltimaPagina = documentosIniciais.length;
  let cursor = documentosIniciais[documentosIniciais.length - 1] || null;
  let ativos = docs.filter(d => d.data().arquivado !== true).length;

  while (ativos < MESES_POR_PAGINA && qtdUltimaPagina === MESES_POR_PAGINA && cursor) {
    const q = query(
      colMeses(uid),
      orderBy('ultimaEdicao', 'desc'),
      limit(MESES_POR_PAGINA),
      startAfter(cursor)
    );
    const snapshot = await getDocs(q);
    if (requisicao !== requisicaoMeses) return null;
    qtdUltimaPagina = snapshot.docs.length;
    if (qtdUltimaPagina === 0) break;
    docs.push(...snapshot.docs);
    ativos += snapshot.docs.filter(d => d.data().arquivado !== true).length;
    cursor = snapshot.docs[snapshot.docs.length - 1];
  }

  return { docs, qtdUltimaPagina };
}

window.carregarMaisMeses = async function() {
  if (!estado.ultimoDocMes) return;
  const uid = estado.usuarioAtual.uid;
  const sessao = requisicaoMeses;
  setCarregando('btn-ver-mais', true, 'Ver mais');
  try {
    const q = query(colMeses(uid), orderBy('ultimaEdicao', 'desc'), limit(MESES_POR_PAGINA), startAfter(estado.ultimoDocMes));
    const snap = await getDocs(q);
    if (sessao !== requisicaoMeses) return;
    const requisicao = ++requisicaoMeses;
    const resultado = await completarPaginaMeses(uid, snap.docs, requisicao);
    if (!resultado || requisicao !== requisicaoMeses) return;
    const idsCarregados = new Set(estado.mesesCarregados.map(mes => mes.id));
    const novosMeses = resultado.docs
      .filter(d => !idsCarregados.has(d.id))
      .map(d => ({ id: d.id, ...d.data() }));
    estado.mesesCarregados  = [...estado.mesesCarregados, ...novosMeses];
    estado.ultimoDocMes     = resultado.docs[resultado.docs.length - 1] || estado.ultimoDocMes;
    estado.mesesDisponiveis = estado.mesesCarregados.filter(mes => mes.arquivado !== true);
    renderizarGridMeses();
    atualizarBotaoVerMais(resultado.qtdUltimaPagina);
  } catch (erro) {
    console.error('Não foi possível carregar mais grupos.', erro);
    alert('Não foi possível carregar mais grupos. Verifique a conexão e tente novamente.');
  } finally {
    setCarregando('btn-ver-mais', false, 'Ver mais');
  }
};

function atualizarBotaoVerMais(qtdRetornada) {
  estado.temMaisMeses = qtdRetornada >= MESES_POR_PAGINA;
  renderizarBotaoVerMais();
}

function renderizarBotaoVerMais() {
  el.btnVerMais.style.display = !estado.gruposArquivados && !estado.buscaMeses.trim() && estado.temMaisMeses ? 'block' : 'none';
}

const cacheTotais = {};

function escutarTotaisMes(uid, mesId) {
  if (estado.unsubListenersMeses[mesId]) return;
  const q = query(colTransacoes(uid, mesId), orderBy('criadoEm', 'desc'));
  estado.unsubListenersMeses[mesId] = onSnapshot(q, (snap) => {
    cacheTotais[mesId] = calcularTotais(snap.docs.map(d => d.data()));
    atualizarCardMes(mesId);
  });
}

function calcularTotais(transacoes) {
  let entradas = 0, saidas = 0;
  transacoes.forEach(transacao => {
    if (transacao.arquivado === true) return;
    const valor = transacao.valorRestante !== undefined ? transacao.valorRestante : transacao.valor;
    if (transacao.tipo === 'entrada') entradas += valor;
    else                               saidas += valor;
  });
  return { entradas, saidas, saldo: entradas - saidas };
}

function atualizarCardMes(mesId) {
  renderizarGridMeses();
}

function statusMes(saldo, entradas) {
  if (entradas === 0 && saldo === 0) return 'neutro';
  if (saldo > 0)  return 'positivo';
  if (saldo === 0) return 'atencao';
  return 'critico';
}

function htmlCardMes(mes, totais) {
  const { entradas, saidas, saldo } = totais;
  const status = statusMes(saldo, entradas);
  const badges = {
    positivo: '<span class="card-mes__badge badge--positivo">● Positivo</span>',
    atencao:  '<span class="card-mes__badge badge--atencao">● Atenção</span>',
    critico:  '<span class="card-mes__badge badge--critico">● Crítico</span>',
    neutro:   '<span class="card-mes__badge badge--neutro">— Sem dados</span>',
  };
  return `
    <div class="card-mes card-mes--${status}" data-mes-id="${mes.id}"
         onclick="abrirMes('${mes.id}')">
      <input class="selecao-item selecao-item--grupo" type="checkbox" aria-label="Selecionar grupo ${escaparHtml(mes.nome)}"
             ${estado.gruposSelecionados.has(mes.id) ? 'checked' : ''}
             onclick="event.stopPropagation()" onchange="selecionarGrupo('${mes.id}',this.checked)" />
      <div class="card-mes__header">
        <span class="card-mes__nome">${escaparHtml(mes.nome)}</span>
        ${badges[status]}
      </div>
      <div class="card-mes__linha">
        <span>Entradas</span>
        <span style="color:var(--cor-entrada)">${fmt(entradas)}</span>
      </div>
      <div class="card-mes__linha">
        <span>Saídas</span>
        <span style="color:var(--cor-saida)">${fmt(saidas)}</span>
      </div>
      <div class="card-mes__saldo">${fmt(saldo)}</div>
      <details class="menu-acoes" onclick="event.stopPropagation()">
        <summary aria-label="Opções do grupo ${escaparHtml(mes.nome)}" title="Opções">⋮</summary>
        <div class="menu-acoes__opcoes">
          <button type="button" onclick="editarMes(event,'${mes.id}')">Editar</button>
          <button type="button" onclick="alternarArquivamentoMes(event,'${mes.id}',${!mes.arquivado})">${mes.arquivado ? 'Restaurar' : 'Arquivar'}</button>
          <button class="menu-acoes__perigo" type="button" onclick="removerMes(event,'${mes.id}')">Excluir</button>
        </div>
      </details>
    </div>
  `;
}

function renderizarGridMeses() {
  const uid = estado.usuarioAtual?.uid;
  if (!uid) return;
  atualizarAcoesGruposSelecionados();

  estado.mesesCarregados.forEach(mes => escutarTotaisMes(uid, mes.id));

  const termo = estado.buscaMeses.trim().toLocaleLowerCase('pt-BR');
  const meses = estado.mesesResultadosBusca
    || (estado.gruposArquivados ? estado.mesesArquivados : estado.mesesCarregados);
  const filtrados = meses.filter(mes =>
    (mes.arquivado === true) === estado.gruposArquivados
      && String(mes.nome || '').toLocaleLowerCase('pt-BR').includes(termo)
  );

  if (meses.length === 0 && !termo) {
    el.gridMeses.innerHTML = estado.gruposArquivados
      ? '<p class="lista-transacoes__vazia">Nenhum grupo arquivado. ✦</p>'
      : '<p class="lista-transacoes__vazia">Nenhum grupo criado ainda. Adicione um acima. ✦</p>';
    return;
  }

  if (filtrados.length === 0) {
    el.gridMeses.innerHTML = termo
      ? '<p class="lista-transacoes__vazia">Nenhum grupo encontrado com essa pesquisa. ✦</p>'
      : estado.gruposArquivados
        ? '<p class="lista-transacoes__vazia">Nenhum grupo arquivado. ✦</p>'
        : '<p class="lista-transacoes__vazia">Nenhum grupo ativo nesta página. ✦</p>';
    return;
  }

  el.gridMeses.innerHTML = filtrados.map(mes => {
    const totais = cacheTotais[mes.id] || { entradas: 0, saidas: 0, saldo: 0 };
    return htmlCardMes(mes, totais);
  }).join('');
  atualizarAcoesGruposSelecionados();
}

function atualizarAcoesGruposSelecionados() {
  const selecionados = estado.gruposSelecionados.size;
  el.acoesGruposSelecionados.hidden = selecionados === 0;
  el.contadorGruposSelecionados.textContent = `${selecionados} grupo${selecionados === 1 ? '' : 's'} selecionado${selecionados === 1 ? '' : 's'}`;
  document.getElementById('acao-arquivar-grupos').hidden = estado.gruposArquivados;
  document.getElementById('acao-restaurar-grupos').hidden = !estado.gruposArquivados;
}

window.selecionarGrupo = function(mesId, selecionado) {
  if (selecionado) estado.gruposSelecionados.add(mesId);
  else estado.gruposSelecionados.delete(mesId);
  atualizarAcoesGruposSelecionados();
};

window.limparSelecaoGrupos = function() {
  estado.gruposSelecionados.clear();
  renderizarGridMeses();
};

window.aplicarAcaoGrupos = async function(acao) {
  const ids = [...estado.gruposSelecionados];
  if (ids.length === 0) return;
  if (acao === 'excluir' && !confirm(`Excluir ${ids.length} grupo${ids.length === 1 ? '' : 's'}?`)) return;
  const uid = estado.usuarioAtual.uid;
  try {
    for (const mesId of ids) {
      if (acao === 'excluir') {
        await excluirGrupo(uid, mesId);
        if (estado.unsubListenersMeses[mesId]) {
          estado.unsubListenersMeses[mesId]();
          delete estado.unsubListenersMeses[mesId];
        }
        delete cacheTotais[mesId];
        estado.mesesCarregados = estado.mesesCarregados.filter(mes => mes.id !== mesId);
        estado.mesesArquivados = estado.mesesArquivados.filter(mes => mes.id !== mesId);
        estado.mesesDisponiveis = estado.mesesDisponiveis.filter(mes => mes.id !== mesId);
        if (estado.mesesResultadosBusca) {
          estado.mesesResultadosBusca = estado.mesesResultadosBusca.filter(mes => mes.id !== mesId);
        }
      } else {
        const arquivado = acao === 'arquivar';
        await updateDoc(docMes(uid, mesId), { arquivado, ultimaEdicao: serverTimestamp() });
        const mes = estado.mesesCarregados.find(item => item.id === mesId)
          || estado.mesesArquivados.find(item => item.id === mesId)
          || estado.mesesResultadosBusca?.find(item => item.id === mesId);
        if (mes) mes.arquivado = arquivado;
        if (arquivado && mes && !estado.mesesArquivados.some(item => item.id === mesId)) {
          estado.mesesArquivados.push(mes);
        }
        if (!arquivado) estado.mesesArquivados = estado.mesesArquivados.filter(item => item.id !== mesId);
        estado.mesesDisponiveis = estado.mesesDisponiveis.filter(item => item.id !== mesId);
        if (!arquivado && mes) estado.mesesDisponiveis.push(mes);
      }
      estado.gruposSelecionados.delete(mesId);
    }
  } catch (erro) {
    console.error('Não foi possível aplicar a ação aos grupos selecionados.', erro);
    alert('Não foi possível concluir a ação para todos os grupos. Verifique a conexão e tente novamente.');
  }
  renderizarGridMeses();
};

window.alternarGruposArquivados = async function(arquivados) {
  estado.gruposArquivados = arquivados;
  estado.gruposSelecionados.clear();
  selecionarAbaGrupos(arquivados ? 'arquivados' : 'ativos');
  atualizarAcoesGruposSelecionados();

  if (arquivados) {
    try {
      const snap = await getDocs(colMeses(estado.usuarioAtual.uid));
      estado.mesesArquivados = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(mes => mes.arquivado === true);
      estado.mesesArquivados.forEach(mes => escutarTotaisMes(estado.usuarioAtual.uid, mes.id));
    } catch (erro) {
      console.error('Não foi possível carregar os grupos arquivados.', erro);
      el.gridMeses.innerHTML = '<p class="lista-transacoes__vazia">Não foi possível carregar os grupos arquivados. Tente novamente.</p>';
      return;
    }
  }
  renderizarBotaoVerMais();
  renderizarGridMeses();
};

function selecionarAbaGrupos(aba) {
  const notasVisiveis = aba === 'notas';
  document.getElementById('btn-grupos-ativos').classList.toggle('aba-grupos--ativa', aba === 'ativos');
  document.getElementById('btn-grupos-ativos').setAttribute('aria-pressed', String(aba === 'ativos'));
  document.getElementById('btn-grupos-arquivados').classList.toggle('aba-grupos--ativa', aba === 'arquivados');
  document.getElementById('btn-grupos-arquivados').setAttribute('aria-pressed', String(aba === 'arquivados'));
  document.getElementById('btn-grupos-notas').classList.toggle('aba-grupos--ativa', notasVisiveis);
  document.getElementById('btn-grupos-notas').setAttribute('aria-pressed', String(notasVisiveis));
  el.buscaMeses.closest('.barra-pesquisa').hidden = notasVisiveis;
  el.gridMeses.hidden = notasVisiveis;
  el.btnVerMais.closest('.ver-mais-wrap').hidden = notasVisiveis;
  el.painelNotas.hidden = !notasVisiveis;
  if (notasVisiveis) {
    estado.gruposSelecionados.clear();
    atualizarAcoesGruposSelecionados();
  }
}

window.abrirAbaNotas = async function() {
  selecionarAbaGrupos('notas');
  estado.notasEscopo = 'usuario';
  estado.notasGrupoId = null;
  await carregarNotas('usuario', null);
};

window.abrirNotasGrupo = async function() {
  estado.notasEscopo = 'grupo';
  estado.notasGrupoId = estado.mesAtualId;
  estado.lancamentosSelecionados.clear();
  atualizarAcoesLancamentosSelecionados();
  document.getElementById('btn-lancamentos-ativos').classList.remove('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-ativos').setAttribute('aria-pressed', 'false');
  document.getElementById('btn-lancamentos-arquivados').classList.remove('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-arquivados').setAttribute('aria-pressed', 'false');
  document.getElementById('btn-lancamentos-notas').classList.add('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-notas').setAttribute('aria-pressed', 'true');
  el.filtrosLancamentos.hidden = true;
  el.acoesLancamentosSelecionados.hidden = true;
  el.lista.hidden = true;
  el.painelNotasGrupo.hidden = false;
  await carregarNotas('grupo', estado.mesAtualId);
};

async function carregarNotas(escopo, mesId) {
  const requisicao = ++estado.requisicaoNotas;
  el.listaNotas.innerHTML = '<p class="lista-transacoes__vazia">Carregando notas...</p>';
  el.listaNotasGrupo.innerHTML = '<p class="lista-transacoes__vazia">Carregando notas...</p>';
  try {
    const notasRef = colNotas(estado.usuarioAtual.uid, escopo, mesId);
    const snap = await getDocs(query(notasRef, orderBy('atualizadaEm', 'desc')));
    if (requisicao !== estado.requisicaoNotas
      || estado.notasEscopo !== escopo
      || estado.notasGrupoId !== mesId) return;
    estado.notas = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderizarNotas();
  } catch (erro) {
    if (requisicao !== estado.requisicaoNotas) return;
    console.error('Não foi possível carregar as notas.', erro);
    const lista = escopo === 'grupo' ? el.listaNotasGrupo : el.listaNotas;
    lista.innerHTML = '<p class="lista-transacoes__vazia">Não foi possível carregar as notas. Tente novamente.</p>';
  }
};

window.abrirModalNota = function() {
  estado.notaEditandoId = null;
  el.formNota.reset();
  el.erroNotas.textContent = '';
  el.tituloModalNota.textContent = estado.notasEscopo === 'grupo'
    ? `Nova nota · ${estado.mesAtualNome}`
    : 'Nova nota';
  el.btnSalvarNota.textContent = 'Salvar nota';
  el.modalNota.classList.remove('modal-overlay--escondida');
  setTimeout(() => el.tituloNota.focus(), 50);
};

function renderizarNotas() {
  const lista = estado.notasEscopo === 'grupo' ? el.listaNotasGrupo : el.listaNotas;
  if (estado.notas.length === 0) {
    lista.innerHTML = estado.notasEscopo === 'grupo'
      ? '<p class="lista-transacoes__vazia">As notas deste grupo aparecerão aqui. ✦</p>'
      : '<p class="lista-transacoes__vazia">Suas notas aparecerão aqui. ✦</p>';
    return;
  }
  lista.innerHTML = estado.notas.map(nota => {
    const data = dataDaTransacao(nota.atualizadaEm || nota.criadaEm);
    return `
      <article class="nota-card">
        <div class="nota-card__cabecalho">
          <div class="nota-card__titulo">${escaparHtml(nota.titulo || 'Nota')}</div>
          ${data ? `<time class="nota-card__data">${data.toLocaleDateString('pt-BR')}</time>` : ''}
        </div>
        <p class="nota-card__texto">${escaparHtml(nota.texto || '')}</p>
        <details class="menu-acoes menu-acoes--nota">
          <summary aria-label="Opções da nota ${escaparHtml(nota.titulo || 'Nota')}" title="Opções">⋮</summary>
          <div class="menu-acoes__opcoes">
            <button type="button" onclick="editarNota('${nota.id}')">Editar</button>
            <button class="menu-acoes__perigo" type="button" onclick="excluirNota('${nota.id}')">Excluir</button>
          </div>
        </details>
      </article>`;
  }).join('');
}

el.formNota.addEventListener('submit', async event => {
  event.preventDefault();
  const titulo = el.tituloNota.value.trim();
  const texto = el.textoNota.value.trim();
  el.erroNotas.textContent = '';
  if (!titulo && !texto) {
    el.erroNotas.textContent = 'Escreva um título ou uma nota antes de salvar.';
    return;
  }
  el.btnSalvarNota.disabled = true;
  el.btnSalvarNota.textContent = 'Salvando...';
  const uid = estado.usuarioAtual.uid;
  const dados = { titulo, texto, atualizadaEm: serverTimestamp() };
  try {
    if (estado.notaEditandoId) {
      await updateDoc(docNota(uid, estado.notaEditandoId), dados);
      const nota = estado.notas.find(item => item.id === estado.notaEditandoId);
      if (nota) Object.assign(nota, dados, { atualizadaEm: new Date().toISOString() });
    } else {
      const referencia = await addDoc(colNotas(uid, estado.notasEscopo, estado.notasGrupoId), {
        ...dados,
        criadaEm: serverTimestamp(),
      });
      estado.notas.unshift({ id: referencia.id, ...dados, atualizadaEm: new Date().toISOString(), criadaEm: new Date().toISOString() });
    }
    estado.notas.sort((a, b) =>
      (dataDaTransacao(b.atualizadaEm)?.getTime() || 0) - (dataDaTransacao(a.atualizadaEm)?.getTime() || 0)
    );
    cancelarEdicaoNota();
    renderizarNotas();
  } catch (erro) {
    console.error('Não foi possível salvar a nota.', erro);
    el.erroNotas.textContent = 'Não foi possível salvar a nota. Verifique a conexão e tente novamente.';
  } finally {
    el.btnSalvarNota.disabled = false;
    el.btnSalvarNota.textContent = estado.notaEditandoId ? 'Salvar alterações' : 'Salvar nota';
  }
});

window.editarNota = function(notaId) {
  const nota = estado.notas.find(item => item.id === notaId);
  if (!nota) return;
  estado.notaEditandoId = notaId;
  el.tituloNota.value = nota.titulo || '';
  el.textoNota.value = nota.texto || '';
  el.erroNotas.textContent = '';
  el.tituloModalNota.textContent = estado.notasEscopo === 'grupo'
    ? `Editar nota · ${estado.mesAtualNome}`
    : 'Editar nota';
  el.btnSalvarNota.textContent = 'Salvar alterações';
  el.modalNota.classList.remove('modal-overlay--escondida');
  el.tituloNota.focus();
};

window.cancelarEdicaoNota = function() {
  estado.notaEditandoId = null;
  el.formNota.reset();
  el.erroNotas.textContent = '';
  el.tituloModalNota.textContent = 'Nova nota';
  el.btnSalvarNota.textContent = 'Salvar nota';
  el.modalNota.classList.add('modal-overlay--escondida');
};

window.excluirNota = async function(notaId) {
  if (!confirm('Excluir esta nota?')) return;
  try {
    await deleteDoc(docNota(estado.usuarioAtual.uid, notaId));
    estado.notas = estado.notas.filter(nota => nota.id !== notaId);
    if (estado.notaEditandoId === notaId) cancelarEdicaoNota();
    renderizarNotas();
  } catch (erro) {
    console.error('Não foi possível excluir a nota.', erro);
    alert('Não foi possível excluir a nota. Verifique a conexão e tente novamente.');
  }
};

window.alternarArquivamentoMes = async function(event, mesId, arquivar) {
  event.stopPropagation();
  const uid = estado.usuarioAtual.uid;
  const mes = estado.mesesCarregados.find(item => item.id === mesId)
    || estado.mesesArquivados.find(item => item.id === mesId)
    || estado.mesesResultadosBusca?.find(item => item.id === mesId);
  if (!mes) return;

  try {
    await updateDoc(docMes(uid, mesId), {
      arquivado: arquivar,
      ultimaEdicao: serverTimestamp(),
    });
  } catch (erro) {
    console.error('Não foi possível alterar o arquivamento do grupo.', erro);
    alert('Não foi possível atualizar o grupo. Verifique a conexão e tente novamente.');
    return;
  }
  mes.arquivado = arquivar;
  if (estado.mesesResultadosBusca) {
    const resultado = estado.mesesResultadosBusca.find(item => item.id === mesId);
    if (resultado) resultado.arquivado = arquivar;
  }
  if (arquivar) {
    if (!estado.mesesArquivados.some(item => item.id === mesId)) estado.mesesArquivados.push(mes);
  } else {
    estado.mesesArquivados = estado.mesesArquivados.filter(item => item.id !== mesId);
  }
  estado.mesesDisponiveis = estado.mesesDisponiveis.filter(item => item.id !== mesId);
  if (!arquivar) estado.mesesDisponiveis.push(mes);
  renderizarGridMeses();
};

let timerBuscaMeses = null;
let requisicaoBuscaMeses = 0;

el.buscaMeses.addEventListener('input', () => {
  estado.buscaMeses = el.buscaMeses.value;
  const termo = estado.buscaMeses.trim();
  const requisicao = ++requisicaoBuscaMeses;
  clearTimeout(timerBuscaMeses);
  if (!termo) {
    estado.mesesResultadosBusca = null;
    renderizarGridMeses();
    renderizarBotaoVerMais();
    return;
  }
  el.btnVerMais.style.display = 'none';
  el.gridMeses.innerHTML = '<p class="lista-transacoes__vazia">Pesquisando meses...</p>';
  timerBuscaMeses = setTimeout(async () => {
    try {
      const { uid } = estado.usuarioAtual;
      const snap = await getDocs(colMeses(uid));
      if (requisicao !== requisicaoBuscaMeses) return;
      const pesquisa = termo.toLocaleLowerCase('pt-BR');
      const resultados = snap.docs
        .map(d => ({ id: d.id, ...d.data() }))
        .filter(mes => String(mes.nome || '').toLocaleLowerCase('pt-BR').includes(pesquisa));
      await Promise.all(resultados.map(async mes => {
        const transacoes = await getDocs(colTransacoes(uid, mes.id));
        cacheTotais[mes.id] = calcularTotais(transacoes.docs.map(d => d.data()));
      }));
      if (requisicao !== requisicaoBuscaMeses) return;
      estado.mesesResultadosBusca = resultados;
      renderizarGridMeses();
    } catch (erro) {
      console.error('Não foi possível pesquisar os meses.', erro);
      if (requisicao === requisicaoBuscaMeses) {
        el.gridMeses.innerHTML = '<p class="lista-transacoes__vazia">Não foi possível pesquisar os meses. Tente novamente.</p>';
      }
    }
  }, 250);
});

el.formNovoMes.addEventListener('submit', async (e) => {
  e.preventDefault();
  const nome = el.nomeMes.value.trim();
  if (!nome) return;
  const uid = estado.usuarioAtual.uid;
  await addDoc(colMeses(uid), { nome, criadoEm: new Date().toISOString(), ultimaEdicao: serverTimestamp() });
  el.nomeMes.value = '';
});

window.editarMes = async function(event, mesId) {
  event.stopPropagation();
  const mes = estado.mesesCarregados.find(item => item.id === mesId)
    || estado.mesesArquivados.find(item => item.id === mesId)
    || estado.mesesResultadosBusca?.find(item => item.id === mesId);
  if (!mes) return;
  const nome = prompt('Novo nome do mês:', mes.nome);
  if (nome === null) return;
  const novoNome = nome.trim();
  if (!novoNome) {
    alert('O nome do mês não pode ficar vazio.');
    return;
  }
  await updateDoc(docMes(estado.usuarioAtual.uid, mesId), {
    nome: novoNome,
    ultimaEdicao: serverTimestamp(),
  });
  mes.nome = novoNome;
  renderizarGridMeses();
  if (estado.mesAtualId === mesId) {
    estado.mesAtualNome = novoNome;
    el.tituloMesAtual.textContent = novoNome;
  }
};

window.removerMes = async function(event, mesId) {
  event.stopPropagation();
  if (!confirm('Remover este mês e todas as transações?')) return;
  const uid = estado.usuarioAtual.uid;
  try {
    await excluirGrupo(uid, mesId);
  } catch (erro) {
    console.error('Não foi possível excluir o grupo.', erro);
    alert('Não foi possível excluir o grupo. Verifique a conexão e tente novamente.');
    return;
  }
  if (estado.unsubListenersMeses[mesId]) {
    estado.unsubListenersMeses[mesId]();
    delete estado.unsubListenersMeses[mesId];
  }
  delete cacheTotais[mesId];
  estado.mesesCarregados = estado.mesesCarregados.filter(mes => mes.id !== mesId);
  estado.mesesArquivados = estado.mesesArquivados.filter(mes => mes.id !== mesId);
  estado.mesesDisponiveis = estado.mesesDisponiveis.filter(mes => mes.id !== mesId);
  estado.gruposSelecionados.delete(mesId);
  atualizarAcoesGruposSelecionados();
  if (estado.mesesResultadosBusca) {
    estado.mesesResultadosBusca = estado.mesesResultadosBusca.filter(mes => mes.id !== mesId);
  }
  renderizarGridMeses();
};

async function excluirGrupo(uid, mesId) {
  const transacoes = (await getDocs(colTransacoes(uid, mesId))).docs;
  await Promise.all(transacoes.map(async transacao => {
    const abatimentos = await getDocs(colAbatimentos(uid, mesId, transacao.id));
    await Promise.all(abatimentos.docs.map(abatimento => deleteDoc(abatimento.ref)));
    await deleteDoc(transacao.ref);
  }));
  const logs = await getDocs(colLogs(uid, mesId));
  const notas = await getDocs(colNotas(uid, 'grupo', mesId));
  await Promise.all([
    ...logs.docs.map(log => deleteDoc(log.ref)),
    ...notas.docs.map(nota => deleteDoc(nota.ref)),
  ]);
  await deleteDoc(docMes(uid, mesId));
}

async function excluirLancamento(uid, mesId, transacaoId) {
  const abatimentos = await getDocs(colAbatimentos(uid, mesId, transacaoId));
  await Promise.all(abatimentos.docs.map(abatimento => deleteDoc(abatimento.ref)));
  await deleteDoc(doc(db, 'usuarios', uid, 'meses', mesId, 'transacoes', transacaoId));
}

window.abrirMes = function(mesId) {
  const mes = estado.mesesCarregados.find(item => item.id === mesId)
    || estado.mesesResultadosBusca?.find(item => item.id === mesId)
    || estado.mesesArquivados.find(item => item.id === mesId)
    || estado.mesesDisponiveis.find(item => item.id === mesId);
  if (!mes) return;
  estado.mesAtualId   = mesId;
  estado.mesAtualNome = mes.nome;
  estado.lancamentosSelecionados.clear();
  estado.lancamentosArquivados = false;
  document.getElementById('btn-lancamentos-ativos').classList.add('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-ativos').setAttribute('aria-pressed', 'true');
  document.getElementById('btn-lancamentos-arquivados').classList.remove('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-arquivados').setAttribute('aria-pressed', 'false');
  document.getElementById('btn-lancamentos-notas').classList.remove('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-notas').setAttribute('aria-pressed', 'false');
  el.filtrosLancamentos.hidden = false;
  el.lista.hidden = false;
  el.painelNotasGrupo.hidden = true;
  atualizarAcoesLancamentosSelecionados();
  el.tituloMesAtual.textContent = mes.nome;
  mostrarTela('tela-lancamentos');
  escutarTransacoes();
};

window.voltarParaMeses = function() {
  if (estado.unsubTransacoes) { estado.unsubTransacoes(); estado.unsubTransacoes = null; }
  estado.mesAtualId = null;
  estado.transacoes = [];
  estado.lancamentosSelecionados.clear();
  mostrarTela('tela-meses');
};

function escutarTransacoes() {
  if (estado.unsubTransacoes) estado.unsubTransacoes();
  const { uid } = estado.usuarioAtual;
  const mesId   = estado.mesAtualId;
  const q = query(colTransacoes(uid, mesId), orderBy('criadoEm', 'desc'));
  estado.unsubTransacoes = onSnapshot(q, (snap) => {
    estado.transacoes = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    renderizarLancamentos();
  });
}

async function salvarTransacaoNoMes(uid, mesId, dados) {
  await addDoc(colTransacoes(uid, mesId), { ...dados, criadoEm: new Date().toISOString() });
  await updateDoc(docMes(uid, mesId), { ultimaEdicao: serverTimestamp() });
  await registrarLog(uid, mesId, 'adicionou', { descricao: dados.descricao, valor: dados.valor });
}

el.formTransacao.addEventListener('submit', async (e) => {
  e.preventDefault();
  const descricao = el.descricao.value.trim();
  const valor     = parseFloat(el.valor.value);
  const tipo      = document.querySelector('input[name="tipo"]:checked')?.value;
  if (!descricao || !valor || valor <= 0 || !tipo) { alert('Preencha todos os campos corretamente.'); return; }
  const btn = document.getElementById('btn-adicionar');
  btn.disabled = true; btn.textContent = 'Salvando...';
  const { uid } = estado.usuarioAtual;
  await salvarTransacaoNoMes(uid, estado.mesAtualId, { descricao, valor, valorRestante: valor, tipo });
  el.formTransacao.reset();
  btn.disabled = false; btn.textContent = 'Adicionar Transação';
});

window.removerTransacao = async function(id) {
  if (!confirm('Remover esta transação?')) return;
  const { uid } = estado.usuarioAtual;
  const transacao = estado.transacoes.find(t => t.id === id);
  await excluirLancamento(uid, estado.mesAtualId, id);
  await updateDoc(docMes(uid, estado.mesAtualId), { ultimaEdicao: serverTimestamp() });
  if (transacao) await registrarLog(uid, estado.mesAtualId, 'removeu', { descricao: transacao.descricao, valor: transacao.valor });
  estado.lancamentosSelecionados.delete(id);
  atualizarAcoesLancamentosSelecionados();
};

window.abrirModalEdicao = function(transacaoId) {
  const transacao = estado.transacoes.find(t => t.id === transacaoId);
  if (!transacao) return;
  estado.transacaoEditando      = transacao;
  el.erroEdicao.textContent     = '';
  el.editDescricao.value        = transacao.descricao;
  el.editValor.value            = transacao.valor;
  document.querySelectorAll('input[name="tipo-edit"]').forEach(r => { r.checked = r.value === transacao.tipo; });
  el.modalEdicao.classList.remove('modal-overlay--escondida');
  setTimeout(() => el.editDescricao.focus(), 50);
};

window.fecharModalEdicao = function() {
  el.modalEdicao.classList.add('modal-overlay--escondida');
  estado.transacaoEditando = null;
};

window.confirmarEdicao = async function() {
  const transacao  = estado.transacaoEditando;
  const novaDesc   = el.editDescricao.value.trim();
  const novoValor  = parseFloat(el.editValor.value);
  const novoTipo   = document.querySelector('input[name="tipo-edit"]:checked')?.value;
  el.erroEdicao.textContent = '';
  if (!novaDesc)                   { el.erroEdicao.textContent = 'Informe a descrição.'; return; }
  if (!novoValor || novoValor <= 0) { el.erroEdicao.textContent = 'Informe um valor válido.'; return; }
  if (!novoTipo)                   { el.erroEdicao.textContent = 'Selecione o tipo.'; return; }
  const btn = document.getElementById('btn-confirmar-edicao');
  btn.disabled = true; btn.textContent = 'Salvando...';
  const { uid }         = estado.usuarioAtual;
  const jaAbatido       = transacao.valor - (transacao.valorRestante !== undefined ? transacao.valorRestante : transacao.valor);
  const novoRestante    = Math.max(0, +(novoValor - jaAbatido).toFixed(2));
  await updateDoc(doc(db, 'usuarios', uid, 'meses', estado.mesAtualId, 'transacoes', transacao.id), {
    descricao: novaDesc, valor: novoValor, valorRestante: novoRestante, tipo: novoTipo,
  });
  await updateDoc(docMes(uid, estado.mesAtualId), { ultimaEdicao: serverTimestamp() });
  await registrarLog(uid, estado.mesAtualId, 'editou', { descricao: novaDesc, valor: novoValor, extra: `era: ${transacao.descricao} / R$${transacao.valor}` });
  btn.disabled = false; btn.textContent = 'Salvar alterações';
  fecharModalEdicao();
};

window.abrirModalMultiMes = function() {
  el.erroMultiMes.textContent = '';
  el.descMultiMes.value       = '';
  el.valorMultiMes.value      = '';
  document.querySelectorAll('input[name="tipo-multi"]').forEach(r => r.checked = false);
  el.listaMultiMes.innerHTML = estado.mesesDisponiveis.length === 0
    ? '<p style="color:var(--cor-texto-suave);font-size:.85rem">Nenhum grupo disponível.</p>'
    : estado.mesesDisponiveis.map(m => `
        <label class="checkbox-mes">
          <input type="checkbox" name="mes-check" value="${m.id}" />
          <span>${escaparHtml(m.nome)}</span>
        </label>`).join('');
  el.modalMultiMes.classList.remove('modal-overlay--escondida');
};

window.fecharModalMultiMes = function() {
  el.modalMultiMes.classList.add('modal-overlay--escondida');
};

window.confirmarMultiMes = async function() {
  el.erroMultiMes.textContent = '';
  const descricao  = el.descMultiMes.value.trim();
  const valor      = parseFloat(el.valorMultiMes.value);
  const tipo       = document.querySelector('input[name="tipo-multi"]:checked')?.value;
  const checkboxes = [...document.querySelectorAll('input[name="mes-check"]:checked')];
  if (!descricao)              { el.erroMultiMes.textContent = 'Informe a descrição.'; return; }
  if (!valor || valor <= 0)    { el.erroMultiMes.textContent = 'Informe um valor válido.'; return; }
  if (!tipo)                   { el.erroMultiMes.textContent = 'Selecione o tipo.'; return; }
  if (checkboxes.length === 0) { el.erroMultiMes.textContent = 'Selecione ao menos um mês.'; return; }
  const btn = document.getElementById('btn-confirmar-multi');
  btn.disabled = true; btn.textContent = 'Salvando...';
  const { uid } = estado.usuarioAtual;
  await Promise.all(checkboxes.map(cb => salvarTransacaoNoMes(uid, cb.value, { descricao, valor, valorRestante: valor, tipo })));
  btn.disabled = false; btn.textContent = 'Lançar em todos';
  fecharModalMultiMes();
};

window.abrirModalAbatimento = async function(transacaoId) {
  const transacao = estado.transacoes.find(t => t.id === transacaoId);
  if (!transacao) return;
  estado.transacaoAbatendo      = transacao;
  el.erroAbatimento.textContent = '';
  el.valorAbatimento.value      = '';
  el.descAbatimento.value       = '';
  const valorRestante = transacao.valorRestante !== undefined ? transacao.valorRestante : transacao.valor;
  el.modalInfo.innerHTML = `<strong>${transacao.descricao}</strong><br>Original: ${fmt(transacao.valor)} &nbsp;|&nbsp; Restante: <strong>${fmt(valorRestante)}</strong>`;
  await carregarHistoricoAbatimentos(transacaoId);
  el.modalAbatimento.classList.remove('modal-overlay--escondida');
};

async function carregarHistoricoAbatimentos(transacaoId) {
  const { uid } = estado.usuarioAtual;
  const q = query(colAbatimentos(uid, estado.mesAtualId, transacaoId), orderBy('criadoEm', 'desc'));
  const snap = await getDocs(q);
  if (snap.empty) { el.modalHistorico.innerHTML = ''; return; }
  el.modalHistorico.innerHTML = `
    <p class="historico-titulo">Histórico de abatimentos</p>
    ${snap.docs.map(d => {
      const ab = d.data();
      const data = new Date(ab.criadoEm).toLocaleDateString('pt-BR');
      return `<div class="historico-item"><span>${ab.descricao || 'Abatimento'} · ${data}</span><span>- ${fmt(ab.valor)}</span></div>`;
    }).join('')}`;
}

window.fecharModalAbatimento = function() {
  el.modalAbatimento.classList.add('modal-overlay--escondida');
  estado.transacaoAbatendo = null;
};

window.confirmarAbatimento = async function() {
  const transacao     = estado.transacaoAbatendo;
  const valorAbater   = parseFloat(el.valorAbatimento.value);
  const descricaoAb   = el.descAbatimento.value.trim() || 'Abatimento';
  const valorRestante = transacao.valorRestante !== undefined ? transacao.valorRestante : transacao.valor;
  el.erroAbatimento.textContent = '';
  if (!valorAbater || valorAbater <= 0) { el.erroAbatimento.textContent = 'Informe um valor válido.'; return; }
  if (valorAbater > valorRestante)      { el.erroAbatimento.textContent = `Máximo: ${fmt(valorRestante)}`; return; }
  const { uid }      = estado.usuarioAtual;
  const novoRestante = +(valorRestante - valorAbater).toFixed(2);
  await addDoc(colAbatimentos(uid, estado.mesAtualId, transacao.id), { valor: valorAbater, descricao: descricaoAb, criadoEm: new Date().toISOString() });
  await updateDoc(doc(db, 'usuarios', uid, 'meses', estado.mesAtualId, 'transacoes', transacao.id), { valorRestante: novoRestante });
  await updateDoc(docMes(uid, estado.mesAtualId), { ultimaEdicao: serverTimestamp() });
  await registrarLog(uid, estado.mesAtualId, 'abateu', { descricao: transacao.descricao, valor: valorAbater });
  fecharModalAbatimento();
};

function renderizarLancamentos() {
  renderizarLista();
  atualizarResumo();
}

function renderizarLista() {
  atualizarAcoesLancamentosSelecionados();
  if (estado.transacoes.length === 0) {
    el.lista.innerHTML = estado.lancamentosArquivados
      ? '<li class="lista-transacoes__vazia">Nenhum lançamento arquivado. ✦</li>'
      : '<li class="lista-transacoes__vazia">Nenhuma transação ainda. Adicione uma acima. ✦</li>';
    return;
  }
  const termo = el.buscaTransacoes.value.trim().toLocaleLowerCase('pt-BR');
  const inicio = el.dataInicioTransacoes.value;
  const fim = el.dataFimTransacoes.value;
  const filtradas = estado.transacoes.filter(t => {
    if ((t.arquivado === true) !== estado.lancamentosArquivados) return false;
    const correspondeBusca = String(t.descricao || '').toLocaleLowerCase('pt-BR').includes(termo);
    return correspondeBusca && dentroDoPeriodo(dataDaTransacao(t.criadoEm), inicio, fim);
  });
  if (filtradas.length === 0) {
    el.lista.innerHTML = termo || inicio || fim
      ? '<li class="lista-transacoes__vazia">Nenhum lançamento encontrado para esses critérios. ✦</li>'
      : estado.lancamentosArquivados
        ? '<li class="lista-transacoes__vazia">Nenhum lançamento arquivado. ✦</li>'
        : '<li class="lista-transacoes__vazia">Nenhum lançamento ativo. ✦</li>';
    return;
  }
  el.lista.innerHTML = filtradas.map(t => {
    const vr      = t.valorRestante !== undefined ? t.valorRestante : t.valor;
    const abatido = vr < t.valor;
    const sinal   = t.tipo === 'entrada' ? '+' : '-';
    const cls     = t.tipo === 'entrada' ? 'transacao--entrada' : 'transacao--saida';
    const data = dataDaTransacao(t.criadoEm);
    return `
      <li class="transacao ${cls} ${t.arquivado ? 'transacao--arquivada' : ''}">
        <input class="selecao-item" type="checkbox" aria-label="Selecionar lançamento ${escaparHtml(t.descricao)}"
               ${estado.lancamentosSelecionados.has(t.id) ? 'checked' : ''}
               onchange="selecionarLancamento('${t.id}',this.checked)" />
        <div class="transacao__info">
          <span class="transacao__descricao">${escaparHtml(t.descricao)}</span>
          ${data ? `<span class="transacao__data">${data.toLocaleDateString('pt-BR')}</span>` : ''}
          ${abatido ? `<span class="transacao__abatido">Restante: ${fmt(vr)} de ${fmt(t.valor)}</span>` : ''}
        </div>
        <span class="transacao__valor">${sinal} ${fmt(vr)}</span>
        <details class="menu-acoes menu-acoes--lista">
          <summary aria-label="Opções do lançamento ${escaparHtml(t.descricao)}" title="Opções">⋮</summary>
          <div class="menu-acoes__opcoes">
            <button type="button" onclick="abrirModalEdicao('${t.id}')">Editar</button>
            ${!t.arquivado && t.tipo === 'saida' ? `<button type="button" onclick="abrirModalAbatimento('${t.id}')">Abater</button>` : ''}
            <button type="button" onclick="alternarArquivamentoTransacao('${t.id}',${!t.arquivado})">${t.arquivado ? 'Restaurar' : 'Arquivar'}</button>
            <button class="menu-acoes__perigo" type="button" onclick="removerTransacao('${t.id}')">Excluir</button>
          </div>
        </details>
      </li>`;
  }).join('');
}

function atualizarAcoesLancamentosSelecionados() {
  const selecionados = estado.lancamentosSelecionados.size;
  el.acoesLancamentosSelecionados.hidden = selecionados === 0;
  el.contadorLancamentosSelecionados.textContent = `${selecionados} lançamento${selecionados === 1 ? '' : 's'} selecionado${selecionados === 1 ? '' : 's'}`;
  document.getElementById('acao-arquivar-lancamentos').hidden = estado.lancamentosArquivados;
  document.getElementById('acao-restaurar-lancamentos').hidden = !estado.lancamentosArquivados;
}

window.alternarLancamentosArquivados = function(arquivados) {
  estado.lancamentosArquivados = arquivados;
  estado.lancamentosSelecionados.clear();
  document.getElementById('btn-lancamentos-ativos').classList.toggle('aba-grupos--ativa', !arquivados);
  document.getElementById('btn-lancamentos-ativos').setAttribute('aria-pressed', String(!arquivados));
  document.getElementById('btn-lancamentos-arquivados').classList.toggle('aba-grupos--ativa', arquivados);
  document.getElementById('btn-lancamentos-arquivados').setAttribute('aria-pressed', String(arquivados));
  document.getElementById('btn-lancamentos-notas').classList.remove('aba-grupos--ativa');
  document.getElementById('btn-lancamentos-notas').setAttribute('aria-pressed', 'false');
  el.filtrosLancamentos.hidden = false;
  el.lista.hidden = false;
  el.painelNotasGrupo.hidden = true;
  renderizarLancamentos();
};

window.selecionarLancamento = function(transacaoId, selecionado) {
  if (selecionado) estado.lancamentosSelecionados.add(transacaoId);
  else estado.lancamentosSelecionados.delete(transacaoId);
  atualizarAcoesLancamentosSelecionados();
};

window.limparSelecaoLancamentos = function() {
  estado.lancamentosSelecionados.clear();
  renderizarLista();
};

window.alternarArquivamentoTransacao = async function(transacaoId, arquivar) {
  const { uid } = estado.usuarioAtual;
  try {
    await updateDoc(doc(db, 'usuarios', uid, 'meses', estado.mesAtualId, 'transacoes', transacaoId), {
      arquivado: arquivar,
    });
    await updateDoc(docMes(uid, estado.mesAtualId), { ultimaEdicao: serverTimestamp() });
    estado.lancamentosSelecionados.delete(transacaoId);
    renderizarLista();
  } catch (erro) {
    console.error('Não foi possível alterar o arquivamento do lançamento.', erro);
    alert('Não foi possível atualizar o lançamento. Verifique a conexão e tente novamente.');
  }
};

window.aplicarAcaoLancamentos = async function(acao) {
  const ids = [...estado.lancamentosSelecionados];
  if (ids.length === 0) return;
  if (acao === 'excluir' && !confirm(`Excluir ${ids.length} lançamento${ids.length === 1 ? '' : 's'}?`)) return;
  const { uid } = estado.usuarioAtual;
  try {
    for (const transacaoId of ids) {
      if (acao === 'excluir') {
        const transacao = estado.transacoes.find(item => item.id === transacaoId);
        await excluirLancamento(uid, estado.mesAtualId, transacaoId);
        if (transacao) {
          await registrarLog(uid, estado.mesAtualId, 'removeu', { descricao: transacao.descricao, valor: transacao.valor });
        }
      } else {
        await updateDoc(doc(db, 'usuarios', uid, 'meses', estado.mesAtualId, 'transacoes', transacaoId), {
          arquivado: acao === 'arquivar',
        });
      }
      await updateDoc(docMes(uid, estado.mesAtualId), { ultimaEdicao: serverTimestamp() });
      estado.lancamentosSelecionados.delete(transacaoId);
    }
  } catch (erro) {
    console.error('Não foi possível aplicar a ação aos lançamentos selecionados.', erro);
    alert('Não foi possível concluir a ação para todos os lançamentos. Verifique a conexão e tente novamente.');
  }
  renderizarLancamentos();
};

[
  el.buscaTransacoes,
  el.dataInicioTransacoes,
  el.dataFimTransacoes,
].forEach(campo => campo.addEventListener('input', renderizarLista));

function atualizarResumo() {
  const ativas   = estado.transacoes.filter(t => t.arquivado !== true);
  const entradas = ativas.filter(t => t.tipo === 'entrada').reduce((a, t) => a + (t.valorRestante !== undefined ? t.valorRestante : t.valor), 0);
  const saidas   = ativas.filter(t => t.tipo === 'saida').reduce((a, t) => a + (t.valorRestante !== undefined ? t.valorRestante : t.valor), 0);
  const saldo    = entradas - saidas;
  el.totalEntradas.textContent = fmt(entradas);
  el.totalSaidas.textContent   = fmt(saidas);
  el.saldoTotal.textContent    = fmt(saldo);
  el.cardSaldo.classList.toggle('saldo-negativo', saldo < 0);
}

window.abrirHistoricoAtividades = async function(global = false) {
  estado.historicoGlobal = global;
  document.getElementById('titulo-historico').textContent = global
    ? '⊙ Histórico geral'
    : `⊙ Atividades · ${estado.mesAtualNome}`;
  el.modalHistoricoAtiv.classList.remove('modal-overlay--escondida');
  el.listaLogs.innerHTML = '<p style="color:var(--cor-texto-suave);font-size:.85rem;text-align:center;padding:1rem">Carregando...</p>';
  const { uid } = estado.usuarioAtual;
  try {
    if (global) {
      const meses = (await getDocs(colMeses(uid))).docs.map(d => ({ id: d.id, ...d.data() }));
      const grupos = await Promise.all(meses.map(async mes => {
        const snap = await getDocs(query(colTransacoes(uid, mes.id), orderBy('criadoEm', 'desc')));
        return snap.docs.map(d => ({ ...d.data(), mesNome: mes.nome }));
      }));
      estado.logsPagina = grupos.flat();
    } else {
      const q = query(colLogs(uid, estado.mesAtualId), orderBy('criadoEm', 'desc'));
      const snap = await getDocs(q);
      estado.logsPagina = snap.docs.map(d => ({ ...d.data(), mesNome: estado.mesAtualNome }));
    }
    estado.logsPagina.sort((a, b) => (dataDaTransacao(b.criadoEm)?.getTime() || 0) - (dataDaTransacao(a.criadoEm)?.getTime() || 0));
    renderizarLogsFiltrados();
  } catch (erro) {
    console.error('Não foi possível carregar o histórico.', erro);
    el.listaLogs.innerHTML = '<p class="lista-transacoes__vazia">Não foi possível carregar o histórico. Tente novamente.</p>';
  }
};

function renderizarLogsFiltrados() {
  const termo = el.buscaAtividades.value.trim().toLocaleLowerCase('pt-BR');
  const inicio = el.dataInicioAtividades.value;
  const fim = el.dataFimAtividades.value;
  const filtrados = estado.logsPagina.filter(log => {
    const texto = [log.descricao, log.acao, log.tipo, log.mesNome, log.extra].join(' ').toLocaleLowerCase('pt-BR');
    return texto.includes(termo) && dentroDoPeriodo(dataDaTransacao(log.criadoEm), inicio, fim);
  });
  if (filtrados.length === 0) {
    el.listaLogs.innerHTML = '<p class="lista-transacoes__vazia">Nenhuma atividade encontrada para esses critérios.</p>';
    return;
  }
  const icones = { adicionou: '＋', removeu: '✕', editou: '✎', abateu: '⊖' };
  const cores  = { adicionou: 'var(--cor-entrada)', removeu: 'var(--cor-saida)', editou: 'var(--cor-acento)', abateu: 'var(--cor-alerta)' };
  el.listaLogs.innerHTML = filtrados.map(log => {
    const data = dataDaTransacao(log.criadoEm);
    if (!data) return '';
    const dataFmt = data.toLocaleDateString('pt-BR', { day: '2-digit', month: 'short', year: 'numeric' });
    const horaFmt = data.toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });
    const acao = String(log.acao || 'atividade');
    const icone = estado.historicoGlobal ? (log.tipo === 'entrada' ? '↑' : '↓') : (icones[acao] || '●');
    const cor   = estado.historicoGlobal
      ? (log.tipo === 'entrada' ? 'var(--cor-entrada)' : 'var(--cor-saida)')
      : (cores[acao] || 'var(--cor-texto-suave)');
    const valorHistorico = log.valorRestante !== undefined ? log.valorRestante : log.valor;
    const titulo = estado.historicoGlobal
      ? `${log.tipo === 'entrada' ? 'Entrada' : 'Saída'} <strong>${escaparHtml(log.descricao || '')}</strong>${valorHistorico !== undefined ? ` — ${log.tipo === 'entrada' ? '+' : '-'} ${fmt(valorHistorico)}` : ''}`
      : `${escaparHtml(acao.charAt(0).toUpperCase() + acao.slice(1))} <strong>${escaparHtml(log.descricao || '')}</strong>${log.valor ? ` — ${fmt(log.valor)}` : ''}`;
    return `
      <div class="log-item">
        <span class="log-item__icone" style="color:${cor}">${icone}</span>
        <div class="log-item__info">
          <span class="log-item__acao">${titulo}</span>
          ${estado.historicoGlobal ? `<span class="log-item__extra">${escaparHtml(log.mesNome || 'Mês')}</span>` : ''}
          ${!estado.historicoGlobal && log.extra ? `<span class="log-item__extra">${escaparHtml(log.extra)}</span>` : ''}
          <span class="log-item__data">${dataFmt} às ${horaFmt}</span>
        </div>
      </div>`;
  }).join('');
}

[
  el.buscaAtividades,
  el.dataInicioAtividades,
  el.dataFimAtividades,
].forEach(campo => campo.addEventListener('input', renderizarLogsFiltrados));

window.fecharHistoricoAtividades = function() {
  el.modalHistoricoAtiv.classList.add('modal-overlay--escondida');
};


onAuthStateChanged(auth, (usuario) => {
  if (usuario) {
    estado.usuarioAtual         = usuario;
    el.usuarioNome.textContent  = usuario.displayName || usuario.email;
    el.usuarioNome2.textContent = usuario.displayName || usuario.email;
    mostrarTela('tela-meses');
    escutarMeses(usuario.uid);
  } else {
    estado.usuarioAtual = null;
    mostrarTela('tela-auth');
  }
});