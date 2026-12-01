(function () {
  'use strict';

  const API_URL = 'http://localhost:3000';

  // Lista de idiomas suportados pelo tradutor (código ISO, nome e bandeira)
  const LANGUAGES = [
    { code: 'pt',    name: 'Português',   flag: '🇧🇷' },
    { code: 'en',    name: 'Inglês',      flag: '🇺🇸' },
    { code: 'es',    name: 'Espanhol',    flag: '🇪🇸' },
    { code: 'fr',    name: 'Francês',     flag: '🇫🇷' },
    { code: 'de',    name: 'Alemão',      flag: '🇩🇪' },
    { code: 'it',    name: 'Italiano',    flag: '🇮🇹' },
    { code: 'ja',    name: 'Japonês',     flag: '🇯🇵' },
    { code: 'zh-CN', name: 'Chinês',      flag: '🇨🇳' },
    { code: 'ko',    name: 'Coreano',     flag: '🇰🇷' },
    { code: 'ru',    name: 'Russo',       flag: '🇷🇺' },
    { code: 'ar',    name: 'Árabe',       flag: '🇸🇦' },
    { code: 'hi',    name: 'Hindi',       flag: '🇮🇳' },
    { code: 'nl',    name: 'Holandês',    flag: '🇳🇱' },
    { code: 'sv',    name: 'Sueco',       flag: '🇸🇪' },
    { code: 'pl',    name: 'Polonês',     flag: '🇵🇱' },
    { code: 'tr',    name: 'Turco',       flag: '🇹🇷' },
    { code: 'el',    name: 'Grego',       flag: '🇬🇷' },
    { code: 'he',    name: 'Hebraico',    flag: '🇮🇱' },
    { code: 'th',    name: 'Tailandês',   flag: '🇹🇭' },
    { code: 'vi',    name: 'Vietnamita',  flag: '🇻🇳' },
    { code: 'id',    name: 'Indonésio',   flag: '🇮🇩' },
    { code: 'uk',    name: 'Ucraniano',   flag: '🇺🇦' },
    { code: 'ro',    name: 'Romeno',      flag: '🇷🇴' },
    { code: 'da',    name: 'Dinamarquês', flag: '🇩🇰' },
    { code: 'no',    name: 'Norueguês',   flag: '🇳🇴' }
  ];

  // Estado inicial: Português (origem) -> Inglês (destino)
  let sourceLang = LANGUAGES[0];
  let targetLang = LANGUAGES[1];
  let currentAbortController = null;

  // Referências aos elementos do DOM
  const sourcePicker     = document.getElementById('sourcePicker');
  const targetPicker     = document.getElementById('targetPicker');
  const sourceBtn        = document.getElementById('sourceBtn');
  const targetBtn        = document.getElementById('targetBtn');
  const sourceMenu       = document.getElementById('sourceMenu');
  const targetMenu       = document.getElementById('targetMenu');
  const sourceFlag       = document.getElementById('sourceFlag');
  const sourceName       = document.getElementById('sourceName');
  const targetFlag       = document.getElementById('targetFlag');
  const targetName       = document.getElementById('targetName');
  const swapBtn          = document.getElementById('swapBtn');
  const sourceText       = document.getElementById('sourceText');
  const translated       = document.getElementById('translatedText');
  const translateBtn     = document.getElementById('translateBtn');
  const outputArea       = document.getElementById('outputArea');
  const charCount        = document.getElementById('charCount');
  const clearBtn         = document.getElementById('clearBtn');
  const copyBtn          = document.getElementById('copyBtn');
  const conversationList = document.getElementById('conversationList');
  const clearHistoryBtn  = document.getElementById('clearHistoryBtn');

  // Preenche as listas suspensas de seleção de idiomas
  function buildMenu(menuEl, selectedCode, onPick) {
    menuEl.innerHTML = '';
    LANGUAGES.forEach(function (lang) {
      const li = document.createElement('li');
      li.dataset.code = lang.code;
      li.innerHTML =
        '<span class="flag">' + lang.flag + '</span>' +
        '<span>' + lang.name + '</span>' +
        '<i class="fas fa-check check"></i>';

      if (lang.code === selectedCode) li.classList.add('active');

      li.addEventListener('click', function (e) {
        e.stopPropagation();
        onPick(lang);
        closeAllMenus();
      });

      menuEl.appendChild(li);
    });
  }

  // Atualiza os menus e evita que origem e destino fiquem com o mesmo idioma
  function refreshMenus() {
    buildMenu(sourceMenu, sourceLang.code, function (lang) {
      if (lang.code === targetLang.code) {
        const tmp = sourceLang;
        sourceLang = targetLang;
        targetLang = tmp;
      } else {
        sourceLang = lang;
      }
      renderUI();
      translate(false);
    });

    buildMenu(targetMenu, targetLang.code, function (lang) {
      if (lang.code === sourceLang.code) {
        const tmp = sourceLang;
        sourceLang = targetLang;
        targetLang = tmp;
      } else {
        targetLang = lang;
      }
      renderUI();
      translate(false);
    });
  }

  // Atualiza bandeiras e nomes dos idiomas exibidos nos botões
  function renderUI() {
    sourceFlag.textContent = sourceLang.flag;
    sourceName.textContent = sourceLang.name;
    targetFlag.textContent = targetLang.flag;
    targetName.textContent = targetLang.name;
    refreshMenus();
  }

  // Controle de abertura e fechamento dos menus de idiomas
  function closeAllMenus() {
    sourcePicker.classList.remove('open');
    targetPicker.classList.remove('open');
  }

  sourceBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    const isOpen = sourcePicker.classList.contains('open');
    closeAllMenus();
    if (!isOpen) sourcePicker.classList.add('open');
  });

  targetBtn.addEventListener('click', function (e) {
    e.stopPropagation();
    const isOpen = targetPicker.classList.contains('open');
    closeAllMenus();
    if (!isOpen) targetPicker.classList.add('open');
  });

  document.addEventListener('click', closeAllMenus);

  // Inverte os idiomas selecionados e traz a tradução atual para o campo de entrada
  swapBtn.addEventListener('click', function () {
    const tmp = sourceLang;
    sourceLang = targetLang;
    targetLang = tmp;

    const current = translated.textContent.trim();
    if (current && !current.startsWith('Digite') && !current.startsWith('⚠️')) {
      sourceText.value = current;
      updateCounter();
    }

    renderUI();
    translate(false);
  });

  // Atualiza o contador de caracteres digitados
  function updateCounter() {
    charCount.textContent = sourceText.value.length;
  }
  sourceText.addEventListener('input', updateCounter);

  // Consulta a API de tradução em tempo real (RF06)
  function translate(registrarNaConversa) {
    const text = sourceText.value.trim();

    if (!text) {
      translated.textContent = 'Digite algo para traduzir...';
      return;
    }

    if (currentAbortController) {
      currentAbortController.abort();
    }
    currentAbortController = new AbortController();

    outputArea.style.opacity = '0.6';

    const url =
      'https://translate.googleapis.com/translate_a/single' +
      '?client=gtx&sl=' + sourceLang.code +
      '&tl=' + targetLang.code +
      '&dt=t&q=' + encodeURIComponent(text);

    fetch(url, { signal: currentAbortController.signal })
      .then(function (response) {
        if (!response.ok) throw new Error('Falha na API');
        return response.json();
      })
      .then(function (data) {
        let result = '';
        if (data && data[0]) {
          for (let i = 0; i < data[0].length; i++) {
            if (data[0][i] && data[0][i][0]) {
              result += data[0][i][0];
            }
          }
        }
        if (!result) result = '—';
        translated.textContent = result;
        outputArea.style.opacity = '1';

        // Salva no histórico da tela e no MySQL
        if (registrarNaConversa) {
          adicionarNaConversa(text, result, sourceLang, targetLang);
          translateBtn.innerHTML = '<i class="fas fa-check"></i> Adicionado à conversa!';
          setTimeout(function () {
            translateBtn.innerHTML = '<i class="fas fa-comments"></i> Registrar na conversa';
          }, 1200);
        }
      })
      .catch(function (err) {
        if (err.name === 'AbortError') return;
        console.error(err);
        translated.textContent = '⚠️ Não foi possível traduzir. Verifique sua conexão.';
        outputArea.style.opacity = '1';
      });
  }

  // Registra a tradução atual ao clicar no botão ou usar Ctrl + Enter
  translateBtn.addEventListener('click', function () {
    translate(true);
  });

  sourceText.addEventListener('keydown', function (e) {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      translate(true);
    }
  });

  // Traduz automaticamente 450ms após o usuário parar de digitar (sem salvar repetido no banco)
  let debounceTimer;
  sourceText.addEventListener('input', function () {
    clearTimeout(debounceTimer);
    debounceTimer = setTimeout(function () {
      if (sourceText.value.trim().length > 0) {
        translate(false);
      } else {
        translated.textContent = 'Digite algo para traduzir...';
      }
    }, 450);
  });

  // Renderiza um item na lista visual da conversa
  function criarCardConversa(original, traduzido, origemLabel, destinoLabel, noTopo) {
    const emptyMsg = conversationList.querySelector('.empty-conv');
    if (emptyMsg) emptyMsg.remove();

    const item = document.createElement('div');
    item.className = 'conv-item';
    item.innerHTML =
      '<div class="conv-langs">' + origemLabel + ' → ' + destinoLabel + '</div>' +
      '<div class="conv-orig"></div>' +
      '<div class="conv-trans"></div>';

    item.querySelector('.conv-orig').textContent = original;
    item.querySelector('.conv-trans').textContent = traduzido;

    if (noTopo) {
      conversationList.prepend(item);
    } else {
      conversationList.appendChild(item);
    }
  }

  // Carrega do MySQL o histórico de conversas salvas do usuário logado
  async function carregarConversasSalvas() {
    const user = JSON.parse(localStorage.getItem('usuarioLogado'));
    if (!user || !user.id_usuario) return;

    try {
      const resp = await fetch(`${API_URL}/api/traducoes/${user.id_usuario}`);
      if (!resp.ok) return;
      const lista = await resp.json();

      if (lista && lista.length > 0) {
        conversationList.innerHTML = '';
        lista.forEach(function (item) {
          criarCardConversa(
            item.texto_original,
            item.texto_traduzido,
            item.idioma_origem,
            item.idioma_destino,
            false
          );
        });
      }
    } catch (err) {
      console.error('Erro ao carregar histórico do MySQL:', err);
    }
  }

  // Insere o par (original + tradução) na tela e salva no MySQL
  async function adicionarNaConversa(original, traduzido, deLang, paraLang) {
    const origemLabel = deLang.flag + ' ' + deLang.name;
    const destinoLabel = paraLang.flag + ' ' + paraLang.name;

    criarCardConversa(original, traduzido, origemLabel, destinoLabel, true);

    const user = JSON.parse(localStorage.getItem('usuarioLogado'));
    if (!user || !user.id_usuario) {
      alert('Faça login antes para salvar a tradução no banco de dados.');
      return;
    }

    try {
      const resp = await fetch(`${API_URL}/api/traducoes`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id_usuario: user.id_usuario,
          idioma_origem: origemLabel,
          idioma_destino: destinoLabel,
          texto_original: original,
          texto_traduzido: traduzido
        })
      });

      if (!resp.ok) {
        const erro = await resp.json();
        console.error('Erro ao salvar no MySQL:', erro);
        alert('Erro ao salvar no MySQL: ' + (erro.message || erro.erro));
      }
    } catch (err) {
      console.error('Erro de conexão com o servidor Node:', err);
    }
  }

  // Limpa o histórico da conversa na tela e no MySQL
  if (clearHistoryBtn) {
    clearHistoryBtn.addEventListener('click', async function () {
      conversationList.innerHTML = '<p class="empty-conv">As frases e respostas traduzidas aparecerão aqui.</p>';

      const user = JSON.parse(localStorage.getItem('usuarioLogado'));
      if (user && user.id_usuario) {
        try {
          await fetch(`${API_URL}/api/traducoes/usuario/${user.id_usuario}`, {
            method: 'DELETE'
          });
        } catch (err) {
          console.error('Erro ao limpar histórico no MySQL:', err);
        }
      }
    });
  }

  // Limpa os campos de entrada e saída
  if (clearBtn) {
    clearBtn.addEventListener('click', function () {
      sourceText.value = '';
      translated.textContent = 'Digite algo para traduzir...';
      updateCounter();
      sourceText.focus();
    });
  }

  // Copia o texto traduzido para a área de transferência
  if (copyBtn) {
    copyBtn.addEventListener('click', function () {
      const text = translated.textContent;
      if (!text || text.startsWith('Digite') || text.startsWith('⚠️')) return;

      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(function () {
          copyBtn.innerHTML = '<i class="fas fa-check"></i>';
          setTimeout(function () {
            copyBtn.innerHTML = '<i class="fas fa-copy"></i>';
          }, 1200);
        });
      }
    });
  }

  // Inicializa a interface, carrega histórico do banco e traduz o texto inicial
  renderUI();
  updateCounter();
  carregarConversasSalvas();
  setTimeout(function () { translate(false); }, 300);

})();