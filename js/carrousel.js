// Carrousel des photos de chantier : flèches, compteur, barre, filtres par type de travaux, vidéo en boucle.
// Il défile tout seul, très lentement (demande du fondateur, 04/12/2026), et s'arrête dès qu'on passe
// la souris dessus ou qu'on le touche du doigt. Sans mouvement si l'appareil demande moins d'animations.
(function () {
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VITESSE = 18;      // pixels par seconde : très lent
  var ATTENTE = 8000;    // après un toucher, une flèche ou un glissement du doigt, il repart au bout de 8 s
  var FIN = 1800;        // arrivé au bout, il attend un peu puis revient au début en fondu

  document.querySelectorAll('[data-car]').forEach(function (car) {
    var piste = car.querySelector('.car-piste'), cadre = car.querySelector('.car-cadre');
    var prec = car.querySelector('[data-car-prec]'), suiv = car.querySelector('[data-car-suiv]');
    var outI = car.querySelector('[data-car-i]'), outN = car.querySelector('[data-car-n]'), barre = car.querySelector('[data-car-barre]');
    var toutes = Array.prototype.slice.call(piste.querySelectorAll('.car-diapo'));
    var auto = !reduit;
    // Défilement continu : le magnétisme des photos est coupé, sinon il ramènerait la piste en arrière.
    var aimant = auto ? 'none' : '';
    piste.style.scrollSnapType = aimant;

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

    // État du défilement automatique
    var pos = piste.scrollLeft, enCours = false, survol = false, focus = false, vu = false;
    var pauseJusqua = 0, finDepuis = 0, fondu = false, glisse = false, boucleId = 0, dernier = null;
    function pause(ms) { pauseJusqua = Math.max(pauseJusqua, performance.now() + ms); }

    // Les flèches font glisser la piste elles-mêmes, et un clic pendant le trajet part de la photo visée.
    var cible = null, anim = 0;
    function glisser(vers) {
      var max = piste.scrollWidth - piste.clientWidth;
      vers = Math.max(0, Math.min(max, vers));
      cancelAnimationFrame(anim);
      if (reduit) { piste.scrollLeft = vers; cible = null; maj(); return; }
      var de = piste.scrollLeft, t0 = null, duree = 480;
      glisse = true;
      piste.style.scrollSnapType = 'none';
      anim = requestAnimationFrame(function pas(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
        piste.scrollLeft = de + (vers - de) * e;
        if (k < 1) anim = requestAnimationFrame(pas);
        else { piste.style.scrollSnapType = aimant; piste.scrollLeft = vers; pos = vers; cible = null; glisse = false; maj(); }
      });
    }
    function aller(i) {
      var v = visibles(); if (!v.length) return;
      i = Math.max(0, Math.min(v.length - 1, i));
      cible = i;
      pause(ATTENTE);
      glisser(v[i].offsetLeft - debut());
    }
    function depart() { return cible === null ? courant() : cible; }
    prec.addEventListener('click', function () { aller(depart() - 1); });
    suiv.addEventListener('click', function () { aller(depart() + 1); });
    piste.addEventListener('scroll', function () {
      window.requestAnimationFrame(maj);
      if (!auto || glisse || fondu) return;
      // Si la piste bouge sans nous (doigt, molette, clavier), on laisse la main un moment.
      if (enCours ? Math.abs(piste.scrollLeft - pos) > 3 : performance.now() < pauseJusqua) pause(ATTENTE);
    }, { passive: true });
    window.addEventListener('resize', maj);

    car.querySelectorAll('[data-car-f]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-car-f');
        car.querySelectorAll('[data-car-f]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        toutes.forEach(function (d) { d.hidden = !(f === 'tout' || d.getAttribute('data-cat') === f); });
        var v = visibles();
        v.forEach(function (d, k) { d.setAttribute('aria-label', (k + 1) + ' sur ' + v.length); });
        cancelAnimationFrame(anim); glisse = false; piste.style.scrollSnapType = aimant; cible = null;
        piste.scrollLeft = 0; pos = 0; finDepuis = 0;
        pause(2500);
        maj();
      });
    });

    if (auto) {
      // La souris sur une photo (ou sur une flèche) l'arrête ; il repart quand elle s'en va.
      cadre.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') survol = true; });
      cadre.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { survol = false; pause(500); } });
      // Un toucher du doigt l'arrête aussi.
      cadre.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') pause(ATTENTE); });
      piste.addEventListener('wheel', function () { pause(ATTENTE); }, { passive: true });
      car.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(':focus-visible')) focus = true; });
      car.addEventListener('focusout', function () { focus = false; });

      var boucle = function (t) {
        boucleId = requestAnimationFrame(boucle);
        var dt = dernier === null ? 0 : Math.min(64, t - dernier);
        dernier = t;
        if (survol || focus || glisse || fondu || performance.now() < pauseJusqua) { enCours = false; finDepuis = 0; return; }
        var max = piste.scrollWidth - piste.clientWidth;
        if (max <= 0) return;
        if (!enCours) { pos = piste.scrollLeft; enCours = true; }
        if (pos >= max - 1) {
          if (!finDepuis) finDepuis = t;
          if (t - finDepuis > FIN) {
            fondu = true; enCours = false; finDepuis = 0;
            piste.style.opacity = '0';
            setTimeout(function () {
              piste.scrollLeft = 0; pos = 0;
              piste.style.opacity = '';
              fondu = false;
              pause(1500);
            }, 520);
          }
          return;
        }
        pos = Math.min(max, pos + VITESSE * dt / 1000);
        piste.scrollLeft = pos;
      };
      // Il ne tourne que quand on le voit à l'écran.
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          e.forEach(function (x) {
            vu = x.isIntersecting && x.intersectionRatio >= 0.2;
            cancelAnimationFrame(boucleId); dernier = null; enCours = false;
            if (vu) { pause(1200); boucleId = requestAnimationFrame(boucle); }
          });
        }, { threshold: 0.25 }).observe(piste);
      } else {
        boucleId = requestAnimationFrame(boucle);
      }
    }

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
