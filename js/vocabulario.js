document.addEventListener('DOMContentLoaded', () => {
  const form = document.getElementById('formVocabulario');
  const tabelaCorpo = document.getElementById('tabelaCorpo');
  const inputPalavra = document.getElementById('palavraExpressao');
  const inputTraducao = document.getElementById('traducao');
  const inputFrequencia = document.getElementById('frequenciaUso');

  // Elementos do RF03 (Preferências de Leitura)
  const formPreferencias = document.getElementById('formPreferenciasLeitura');
  const selectEstilo = document.getElementById('estiloVocabulario');
  const inputFonte = document.getElementById('tamanhoFonte');

  const API_URL = 'http://localhost:3000';

  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));
  if (!usuarioLogado || !usuarioLogado.id_usuario) {
    alert('Sessão expirada. Faça login novamente.');
    window.location.href = 'login.html';
    return;
  }

  function aplicarEstiloNaTela(tamanhoPx) {
    const mainContent = document.querySelector('.main-content');
    if (mainContent && tamanhoPx) {
      mainContent.style.fontSize = `${tamanhoPx}px`;
    }
  }

  // Busca palavras e preferências salvas na tabela vocabulario_recomendado
  async function carregarVocabulario() {
    try {
      const response = await axios.get(`${API_URL}/api/vocabulario/${usuarioLogado.id_usuario}`);
      const dados = response.data || [];

      renderizarTabela(dados);

      // Se houver registros no banco, carrega o estilo e a fonte salvos no registro mais recente
      if (dados.length > 0) {
        const maisRecente = dados[0];
        if (selectEstilo && maisRecente.estilo_vocabulario) {
          selectEstilo.value = maisRecente.estilo_vocabulario;
        }
        if (inputFonte && maisRecente.tamanho_fonte) {
          inputFonte.value = maisRecente.tamanho_fonte;
        }
        aplicarEstiloNaTela(maisRecente.tamanho_fonte);
      }
    } catch (error) {
      console.error('Erro ao buscar dados:', error);
      tabelaCorpo.innerHTML = `<tr><td colspan="5" style="text-align:center;">Erro ao carregar os dados.</td></tr>`;
    }
  }

  function renderizarTabela(lista) {
    tabelaCorpo.innerHTML = '';

    if (!lista || lista.length === 0) {
      tabelaCorpo.innerHTML = `<tr><td colspan="5" style="text-align:center;">Nenhuma palavra registrada.</td></tr>`;
      return;
    }

    lista.forEach(item => {
      const dataFmt = new Date(item.data_ultima_ocorrencia).toLocaleDateString('pt-BR');

      const tr = document.createElement('tr');
      tr.innerHTML = `
        <td><strong>${item.palavra_expressao}</strong></td>
        <td>${item.traducao}</td>
        <td>${item.frequencia_uso}x</td>
        <td>${dataFmt}</td>
        <td style="text-align: center;">
          <button class="btn-deletar" data-id="${item.id_recomendacao}" title="Excluir">
            <i class="fas fa-trash-alt"></i>
          </button>
        </td>
      `;
      tabelaCorpo.appendChild(tr);
    });

    document.querySelectorAll('.btn-deletar').forEach(btn => {
      btn.addEventListener('click', () => excluirRegistro(btn.dataset.id));
    });
  }

  // Salva nova palavra + estilo + tamanho da fonte na vocabulario_recomendado
  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    try {
      await axios.post(`${API_URL}/api/vocabulario`, {
        id_usuario: usuarioLogado.id_usuario,
        palavra_expressao: inputPalavra.value.trim(),
        traducao: inputTraducao.value.trim(),
        frequencia_uso: parseInt(inputFrequencia.value, 10) || 1,
        estilo_vocabulario: selectEstilo ? selectEstilo.value : 'simples',
        tamanho_fonte: inputFonte ? parseInt(inputFonte.value, 10) : 16
      });

      form.reset();
      inputFrequencia.value = 1;
      carregarVocabulario();
    } catch (error) {
      console.error('Erro ao salvar:', error);
      alert('Erro ao salvar no banco de dados.');
    }
  });

  // Exclui palavra da vocabulario_recomendado
  async function excluirRegistro(id_recomendacao) {
    if (!confirm('Deseja realmente apagar esta palavra?')) return;

    try {
      await axios.delete(`${API_URL}/api/vocabulario/${id_recomendacao}`);
      carregarVocabulario();
    } catch (error) {
      console.error('Erro ao excluir:', error);
      alert('Erro ao apagar do banco de dados.');
    }
  }

  // Atualiza estilo_vocabulario e tamanho_fonte na vocabulario_recomendado
  if (formPreferencias) {
    formPreferencias.addEventListener('submit', async (e) => {
      e.preventDefault();

      const estilo_vocabulario = selectEstilo.value;
      const tamanho_fonte = parseInt(inputFonte.value, 10) || 16;

      try {
        await axios.put(`${API_URL}/api/vocabulario/preferencias/${usuarioLogado.id_usuario}`, {
          estilo_vocabulario,
          tamanho_fonte
        });

        aplicarEstiloNaTela(tamanho_fonte);
        localStorage.setItem('preferenciasLeitura', JSON.stringify({
          estilo: estilo_vocabulario,
          fonte: tamanho_fonte
        }));

        alert('✅ Preferências de leitura salvas na tabela vocabulario_recomendado!');
      } catch (error) {
        console.error('Erro ao atualizar preferências:', error);
        alert('Erro ao salvar preferências no banco de dados.');
      }
    });
  }

  // Inicialização
  carregarVocabulario();
});