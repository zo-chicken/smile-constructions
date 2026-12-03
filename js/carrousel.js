// Carrousel des photos de chantier : flèches, compteur, barre, filtres par type de travaux, vidéo en boucle.
// On fait défiler du doigt ou avec les flèches ; rien ne bouge tout seul.
(function () {
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  document.querySelectorAll('[data-car]').forEach(function (car) {
    var piste = car.querySelector('.car-piste');
    var prec = car.querySelector('[data-car-prec]'), suiv = car.querySelector('[data-car-suiv]');
    var outI = car.querySelector('[data-car-i]'), outN = car.querySelector('[data-car-n]'), barre = car.querySelector('[data-car-barre]');
    var toutes = Array.prototype.slice.call(piste.querySelectorAll('.car-diapo'));

    function visibles() { return toutes.filter(function (d) { return !d.hidden; }); }
    function debut() { return parseFloat(getComputedStyle(piste).paddingLeft) || 0; }
    function courant() {
      var v = visibles(), x = piste.scrollLeft + debut() + 2, i = 0;
      for (var k = 0; k < v.length; k++) { if (v[k].offsetLeft <= x) i = k; }
      return i;
    }
    function maj() {
      var v = visibles(), max = piste.scrollWidth - piste.clientWidth;
      var fin = piste.scrollLeft >= max - 4;
      var i = fin ? v.length - 1 : courant();
      outI.textContent = v.length ? i + 1 : 0;
      outN.textContent = v.length;
      barre.style.width = (v.length ? ((i + 1) / v.length) * 100 : 0) + '%';
      prec.disabled = piste.scrollLeft <= 4;
      suiv.disabled = fin;
    }
    // Les flèches font glisser la piste elles-mêmes (le magnétisme est coupé le temps du trajet),
    // et un clic pendant le trajet part de la photo visée, pas de celle qui passe.
    var cible = null, anim = 0;
    function glisser(vers) {
      var max = piste.scrollWidth - piste.clientWidth;
      vers = Math.max(0, Math.min(max, vers));
      cancelAnimationFrame(anim);
      if (reduit) { piste.scrollLeft = vers; cible = null; maj(); return; }
      var de = piste.scrollLeft, t0 = null, duree = 480;
      piste.style.scrollSnapType = 'none';
      anim = requestAnimationFrame(function pas(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
        piste.scrollLeft = de + (vers - de) * e;
        if (k < 1) anim = requestAnimationFrame(pas);
        else { piste.style.scrollSnapType = ''; piste.scrollLeft = vers; cible = null; maj(); }
      });
    }
    function aller(i) {
      var v = visibles(); if (!v.length) return;
      i = Math.max(0, Math.min(v.length - 1, i));
      cible = i;
      glisser(v[i].offsetLeft - debut());
    }
    function depart() { return cible === null ? courant() : cible; }
    prec.addEventListener('click', function () { aller(depart() - 1); });
    suiv.addEventListener('click', function () { aller(depart() + 1); });
    piste.addEventListener('scroll', function () { window.requestAnimationFrame(maj); }, { passive: true });
    window.addEventListener('resize', maj);

    car.querySelectorAll('[data-car-f]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-car-f');
        car.querySelectorAll('[data-car-f]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        toutes.forEach(function (d) { d.hidden = !(f === 'tout' || d.getAttribute('data-cat') === f); });
        var v = visibles();
        v.forEach(function (d, k) { d.setAttribute('aria-label', (k + 1) + ' sur ' + v.length); });
        cancelAnimationFrame(anim); piste.style.scrollSnapType = ''; cible = null;
        piste.scrollLeft = 0;
        maj();
      });
    });

    // La vidéo tourne, sans le son, seulement quand on la voit.
    car.querySelectorAll('[data-car-video]').forEach(function (vid) {
      if (reduit || !('IntersectionObserver' in window)) { vid.controls = true; return; }
      new IntersectionObserver(function (e) {
        e.forEach(function (x) {
          if (x.isIntersecting && x.intersectionRatio > 0.55) { var p = vid.play(); if (p && p.catch) p.catch(function () { vid.controls = true; }); }
          else vid.pause();
        });
      }, { threshold: [0, 0.55, 1] }).observe(vid);
    });

    maj();
  });
})();
