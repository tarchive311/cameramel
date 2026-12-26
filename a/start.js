// Sends a visitor to the page in their own language, or in the one they chose before.
(() => {
  const have = document.currentScript.dataset.langs.split(' ');
  let chosen = null; try { chosen = localStorage.getItem('lang'); } catch {}
  const find = want => {
    const w = want.toLowerCase();
    if (w.startsWith('zh')) return /hant|tw|hk|mo/.test(w) ? 'zh-Hant' : 'zh-Hans';
    if (w.startsWith('in')) return 'id';
    return have.find(h => h.toLowerCase() === w) || have.find(h => h.split('-')[0] === w.split('-')[0]);
  };
  const best = [chosen, ...(navigator.languages || [navigator.language])].filter(Boolean).map(find).find(l => have.includes(l)) || 'en';
  location.replace(best + '/' + location.hash);
})();
