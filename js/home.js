// ===== Multi Línguas - Home =====

document.addEventListener('DOMContentLoaded', async () => {
  const API = 'http://localhost:3000';

  // ===== 1. Recupera usuário logado (salvo pelo login.js) =====
  const usuarioLogado = JSON.parse(localStorage.getItem('usuarioLogado'));

  if (!usuarioLogado || !usuarioLogado.id_usuario) {
    alert('Por favor, faça login para continuar.');
    window.location.href = 'login.html';
    return;
  }

  // Preenche o nome e perfil na Home
  const headerUserName = document.getElementById('headerUserName') || document.querySelector('.greeting .highlight');
  const sidebarUserName = document.getElementById('sidebarUserName') || document.querySelector('.user-name');
  const sidebarUserPerfil = document.getElementById('sidebarUserPerfil') || document.querySelector('.user-plan');

  if (headerUserName) headerUserName.textContent = usuarioLogado.nome;
  if (sidebarUserName) sidebarUserName.textContent = usuarioLogado.nome;
  if (sidebarUserPerfil && usuarioLogado.tipo_perfil) {
    sidebarUserPerfil.textContent = usuarioLogado.tipo_perfil.toUpperCase();
  }

  // ===== 2. Busca progresso real do MySQL para os cards da Home =====
  try {
    const res = await axios.get(`${API}/api/progresso/${usuarioLogado.id_usuario}`);
    const dados = res.data || [];

    let totalMin = 0;
    let totalLic = 0;
    const datasSet = new Set();
    const dataHoje = new Date().toISOString().split('T')[0];

    dados.forEach((item) => {
      totalMin += Number(item.minutos_praticados || 0);
      totalLic += Number(item.licoes_concluidas || 0);
      const dataStr = item.data_registro ? String(item.data_registro).slice(0, 10) : dataHoje;
      datasSet.add(dataStr);
    });

    const elMin = document.getElementById('homeTotalMinutos');
    const elLic = document.getElementById('homeTotalLicoes');
    if (elMin) elMin.textContent = `${totalMin} min`;
    if (elLic) elLic.textContent = totalLic;

    if (datasSet.size > 0) {
      const ultimaData = Array.from(datasSet).sort().pop();
      const minutosUltimaData = dados
        .filter((item) => (item.data_registro ? String(item.data_registro).slice(0, 10) : dataHoje) === ultimaData)
        .reduce((acc, item) => acc + Number(item.minutos_praticados || 0), 0);

      const pct = Math.min(Math.round((minutosUltimaData / 20) * 100), 100);
      const elPct = document.getElementById('homeMetaPct');
      const elBarra = document.getElementById('homeMetaBarra');
      if (elPct) elPct.textContent = `${pct}%`;
      if (elBarra) elBarra.style.width = `${pct}%`;
    }
  } catch (err) {
    console.error('Erro ao carregar resumo do progresso na Home:', err);
  }

  // ===== 3. Botão de Sair =====
  const btnSair = document.getElementById('btnSair');
  if (btnSair) {
    btnSair.addEventListener('click', (e) => {
      e.preventDefault();
      localStorage.removeItem('usuarioLogado');
      window.location.href = 'login.html';
    });
  }

  // ===== 4. Menu mobile e Navegação =====
  const menuToggle = document.getElementById('menuToggle');
  const navMobile = document.getElementById('navMobile');
  const navLinks = document.querySelectorAll('.nav-link, .nav-menu a[data-tab]');
  const cards = document.querySelectorAll('.card[data-tab], .action-btn[data-tab]');
  const toast = document.getElementById('toast');

  if (menuToggle && navMobile) {
    menuToggle.addEventListener('click', () => {
      navMobile.classList.toggle('open');
      menuToggle.innerHTML = navMobile.classList.contains('open')
        ? '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>'
        : '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    });
  }

  function ativarAba(tab) {
    if (!tab) return;

    navLinks.forEach(link => {
      link.classList.toggle('active', link.dataset.tab === tab);
    });

    if (navMobile && menuToggle) {
      navMobile.classList.remove('open');
      menuToggle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    }

    const rotas = {
      home: 'home.html',
      chat: 'index.html',
      traducao: 'index.html',
      dicionario: 'vocabulario.html',
      vocabulario: 'vocabulario.html',
      progresso: 'progresso.html'
    };

    const mensagens = {
      home: '🏠 Você já está na página inicial!',
      traducao: '🔤 Abrindo Tradução em Tempo Real...',
      chat: '💬 Abrindo Chat com Tradução...',
      dicionario: '📖 Abrindo Meu Vocabulário...',
      vocabulario: '📖 Abrindo Meu Vocabulário...',
      progresso: '📊 Abrindo Meu Progresso...',
      relatorios: '📋 Abrindo Relatórios Escolares...',
      vip: '⭐ Abrindo Planos VIP...'
    };

    mostrarToast(mensagens[tab] || 'Navegando...');

    if (rotas[tab] && tab !== 'home') {
      setTimeout(() => {
        window.location.href = rotas[tab];
      }, 400);
    }
  }

  navLinks.forEach(link => {
    link.addEventListener('click', (e) => {
      if (link.dataset.tab) {
        e.preventDefault();
        ativarAba(link.dataset.tab);
      }
    });
  });

  cards.forEach(card => {
    card.addEventListener('click', () => {
      ativarAba(card.dataset.tab);
    });
  });

  // ===== 5. Botões opcionais =====
  const btnComecar = document.getElementById('btnComecar');
  if (btnComecar) {
    btnComecar.addEventListener('click', () => {
      mostrarToast('🚀 Vamos começar! Faça sua pré-avaliação.');
    });
  }

  const btnSaibaMais = document.getElementById('btnSaibaMais');
  if (btnSaibaMais) {
    btnSaibaMais.addEventListener('click', () => {
      const quick = document.querySelector('.quick-access') || document.querySelector('.quick-actions');
      if (quick) quick.scrollIntoView({ behavior: 'smooth' });
      mostrarToast('📚 Conheça nossos recursos!');
    });
  }

  const btnContinuar = document.getElementById('btnContinuar');
  if (btnContinuar) {
    btnContinuar.addEventListener('click', () => {
      mostrarToast('📖 Retomando seus estudos...');
      setTimeout(() => window.location.href = 'progresso.html', 400);
    });
  }

  const btnVip = document.getElementById('btnVip');
  if (btnVip) btnVip.addEventListener('click', () => ativarAba('vip'));

  const btnProfile = document.getElementById('btnProfile');
  if (btnProfile) {
    btnProfile.addEventListener('click', () => {
      mostrarToast('👤 Abrindo seu perfil...');
    });
  }

  // ===== 6. Toast =====
  let toastTimeout;
  function mostrarToast(mensagem) {
    if (!toast) return;
    clearTimeout(toastTimeout);
    toast.textContent = mensagem;
    toast.classList.add('show');

    toastTimeout = setTimeout(() => {
      toast.classList.remove('show');
    }, 2500);
  }

  // ===== 7. ESC fecha menu =====
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && navMobile && menuToggle) {
      navMobile.classList.remove('open');
      menuToggle.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round"><path d="M4 7h16M4 12h16M4 17h16"/></svg>';
    }
  });

  // ===== 8. Animação de entrada =====
  const allCards = document.querySelectorAll('.card');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = '1';
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.1, rootMargin: '0px 0px -50px 0px' });

  allCards.forEach((card, index) => {
    card.style.opacity = '0';
    card.style.transform = 'translateY(20px)';
    card.style.transition = `opacity 0.5s ease ${index * 0.06}s, transform 0.5s ease ${index * 0.06}s, box-shadow 0.28s ease, border-color 0.28s ease`;
    observer.observe(card);
  });
});