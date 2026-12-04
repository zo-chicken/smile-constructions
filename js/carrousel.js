// Carrousel des photos de chantier : flèches, compteur, barre, filtres par type de travaux, vidéo en boucle.
// Il tourne tout seul, lentement et sans fin (demandes du fondateur, 04/12/2026) : la série de photos est
// recopiée à la suite, et le rail glisse d'un tour complet puis recommence, sans que cela se voie.
// Le mouvement est une animation confiée à la carte graphique (transform), et non un défilement recalculé
// par la page à chaque image : il reste régulier même quand la page travaille (photos qui arrivent, carte…).
// Dès qu'on passe la souris dessus, qu'on le touche ou qu'on utilise les flèches, l'animation s'arrête et
// la position est rendue au défilement normal, au pixel près : on peut alors faire glisser du doigt.
// Sans mouvement si l'appareil demande moins d'animations.
(function () {
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VITESSE = 27;      // pixels par seconde (18 au départ, +50 % à la demande du fondateur)
  var ATTENTE = 8000;    // après un toucher, une flèche ou un glissement du doigt, il repart au bout de 8 s
  var waapi = typeof Element !== 'undefined' && 'animate' in Element.prototype;

  document.querySelectorAll('[data-car]').forEach(function (car) {
    var piste = car.querySelector('.car-piste'), rail = car.querySelector('.car-rail') || piste, cadre = car.querySelector('.car-cadre');
    var prec = car.querySelector('[data-car-prec]'), suiv = car.querySelector('[data-car-suiv]');
    var outI = car.querySelector('[data-car-i]'), outN = car.querySelector('[data-car-n]'), barre = car.querySelector('[data-car-barre]');
    var toutes = Array.prototype.slice.call(rail.querySelectorAll('.car-diapo'));
    var auto = !reduit && waapi && rail !== piste;
    var copies = [];
    if (auto) {
      toutes.forEach(function (d) {
        var c = d.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('aria-label');
        c.setAttribute('data-copie', '');
        rail.appendChild(c);
        copies.push(c);
      });
    }
    // Défilement continu : le magnétisme des photos est coupé, sinon il ramènerait la piste en arrière.
    var aimant = auto ? 'none' : '';
    piste.style.scrollSnapType = aimant;

    function visibles() { return toutes.filter(function (d) { return !d.hidden; }); }
    function debut() { return parseFloat(getComputedStyle(rail).paddingLeft) || 0; }
    function maxi() { return piste.scrollWidth - piste.clientWidth; }
    // Longueur d'un tour : de la première photo visible à sa copie. 0 si la boucle n'est pas possible.
    function tour() {
      if (!auto) return 0;
      if (anim) return animL;
      var v = visibles(); if (!v.length) return 0;
      var L = copies[toutes.indexOf(v[0])].offsetLeft - v[0].offsetLeft;
      return L > 0 && maxi() >= L ? L : 0;
    }

    // ——— animation (carte graphique) ———
    var anim = null, animL = 0, programme = 0;
    function placer(x) { programme = performance.now(); piste.scrollLeft = x; }
    function decalage() {
      if (!anim) return 0;
      var t = anim.currentTime;
      return t ? (t / 1000 * VITESSE) % animL : 0;
    }
    function position() { return piste.scrollLeft + decalage(); }
    function demarrer() {
      var L = tour(); if (!L) return;
      var s = piste.scrollLeft % L;
      animL = L;
      anim = rail.animate(
        [{ transform: 'translate3d(0,0,0)' }, { transform: 'translate3d(' + (-L) + 'px,0,0)' }],
        { duration: L / VITESSE * 1000, iterations: Infinity, easing: 'linear' }
      );
      anim.currentTime = s / VITESSE * 1000;
      placer(0);
    }
    function arreter() {
      if (!anim) return;
      var d = decalage();
      anim.cancel(); anim = null;
      placer(d);                      // même endroit à l'écran, rendu au défilement normal
    }
    function ramener() {              // revient d'un tour quand on est dans la copie (invisible à l'œil)
      var L = tour();
      if (L && !anim) { var x = piste.scrollLeft; if (x >= L) placer(x % L); }
      return L;
    }

    // ——— photos chargées à la demande ———
    // Une photo (ou sa copie) n'est téléchargée qu'à moins d'un écran de la zone visible,
    // et seulement quand le carrousel approche de l'écran.
    var aCharger = Array.prototype.slice.call(rail.querySelectorAll('img[data-src]'));
    var pret = !('IntersectionObserver' in window);
    function charger(img) {
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.removeAttribute('data-srcset'); }
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    }
    function chargerProches(p) {
      if (!pret || !aCharger.length) return;
      var W = piste.clientWidth || window.innerWidth, de = p - W, a = p + 2 * W;
      for (var k = aCharger.length - 1; k >= 0; k--) {
        var li = aCharger[k].parentNode;
        if (li.hidden) continue;
        var x = li.offsetLeft;
        if (x + li.offsetWidth >= de && x <= a) { charger(aCharger[k]); aCharger.splice(k, 1); }
      }
    }
    if (!pret) {
      var pres = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        pres.disconnect(); pret = true; chargerProches(position());
      }, { rootMargin: '600px 0px' });
      pres.observe(piste);
    }

    // ——— compteur, barre, flèches ———
    var dernierI = -1, dernierN = -1;
    function courant(p) {
      var v = visibles(), L = tour(), x = (L ? p % L : p) + debut() + 2, i = 0;
      for (var k = 0; k < v.length; k++) { if (v[k].offsetLeft <= x) i = k; }
      return i;
    }
    function maj() {
      var v = visibles(), n = v.length, L = tour(), p = position();
      var fin = !L && p >= maxi() - 4;
      var i = fin ? n - 1 : courant(p);
      if (i !== dernierI || n !== dernierN) {   // on n'écrit dans la page que si quelque chose change
        outI.textContent = n ? i + 1 : 0;
        outN.textContent = n;
        barre.style.transform = 'translateX(' + ((n ? ((i + 1) / n) * 100 : 0) - 100) + '%)';
        dernierI = i; dernierN = n;
      }
      var dp = !L && p <= 4;
      if (prec.disabled !== dp) prec.disabled = dp;
      if (suiv.disabled !== fin) suiv.disabled = fin;
      chargerProches(p);
      if (auto) videosVisibles(p);
    }
    // La vidéo tourne, sans le son, seulement quand elle est à l'écran (l'originale comme sa copie).
    // Avec le rail animé, on calcule sa place nous-mêmes plutôt que de compter sur le navigateur.
    var videos = Array.prototype.slice.call(rail.querySelectorAll('[data-car-video]'));
    function videosVisibles(p) {
      var W = piste.clientWidth;
      videos.forEach(function (vid) {
        var li = vid.parentNode, x = li.offsetLeft - p, w = li.offsetWidth;
        var dedans = vu && !li.hidden && x > -w * 0.45 && x + w * 0.55 < W;
        if (dedans && vid.paused) { var pr = vid.play(); if (pr && pr.catch) pr.catch(function () { vid.controls = true; }); }
        else if (!dedans && !vid.paused) vid.pause();
      });
    }

    // ——— quand tourner ———
    var survol = false, focus = false, vu = false, glisse = false, pauseJusqua = 0, tic = 0, repos = 0;
    function doitTourner() {
      return auto && vu && !survol && !focus && !glisse && !document.hidden && performance.now() >= pauseJusqua;
    }
    function verifier() {
      if (doitTourner()) { if (!anim) demarrer(); }
      else if (anim) arreter();
    }
    function pause(ms) { pauseJusqua = Math.max(pauseJusqua, performance.now() + ms); verifier(); }

    // ——— flèches : glissé d'une photo, et un clic pendant le trajet part de la photo visée ———
    var cible = null, glisseId = 0;
    function glisser(vers) {
      vers = Math.max(0, Math.min(maxi(), vers));
      cancelAnimationFrame(glisseId);
      if (reduit) { placer(vers); cible = null; maj(); return; }
      var de = piste.scrollLeft, t0 = null, duree = 480;
      glisse = true;
      piste.style.scrollSnapType = 'none';
      glisseId = requestAnimationFrame(function pas(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
        placer(de + (vers - de) * e);
        if (k < 1) { glisseId = requestAnimationFrame(pas); return; }
        piste.style.scrollSnapType = aimant;
        placer(vers);
        glisse = false;
        ramener();
        cible = null; maj();
      });
    }
    function aller(i) {
      var v = visibles(), n = v.length; if (!n) return;
      pause(ATTENTE);                 // arrête l'animation et rend la main au défilement
      var L = ramener();
      if (!L) { i = Math.max(0, Math.min(n - 1, i)); cible = i; glisser(v[i].offsetLeft - debut()); return; }
      var k = ((i % n) + n) % n, x = v[k].offsetLeft - debut();
      if (i >= n) x += L;                          // après la dernière : vers la copie de la première
      else if (i < 0) placer(piste.scrollLeft + L); // avant la première : on part de la copie
      cible = k;
      glisser(x);
    }
    function depart() { return cible === null ? courant(position()) : cible; }
    prec.addEventListener('click', function () { aller(depart() - 1); });
    suiv.addEventListener('click', function () { aller(depart() + 1); });

    var majPrevue = 0;
    piste.addEventListener('scroll', function () {
      if (!majPrevue) majPrevue = requestAnimationFrame(function () { majPrevue = 0; maj(); });
      if (!auto || glisse || anim || performance.now() - programme < 120) return;
      // La piste bouge sans nous (doigt, molette, clavier) : on laisse la main un moment,
      // puis, le geste fini, on revient d'un tour si on est allé dans la copie.
      pause(ATTENTE);
      clearTimeout(repos);
      repos = setTimeout(function () { if (!glisse && !anim) ramener(); }, 200);
    }, { passive: true });
    window.addEventListener('resize', function () { if (anim) arreter(); maj(); verifier(); });

    car.querySelectorAll('[data-car-f]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-car-f');
        car.querySelectorAll('[data-car-f]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        if (anim) { anim.cancel(); anim = null; }
        cancelAnimationFrame(glisseId); glisse = false; cible = null;
        toutes.forEach(function (d, k) {
          d.hidden = !(f === 'tout' || d.getAttribute('data-cat') === f);
          if (copies[k]) copies[k].hidden = d.hidden;
        });
        var v = visibles();
        v.forEach(function (d, k) { d.setAttribute('aria-label', (k + 1) + ' sur ' + v.length); });
        piste.style.scrollSnapType = aimant;
        placer(0);
        pause(2500);
        maj();
      });
    });

    if (auto) {
      // La souris sur une photo (ou sur une flèche) l'arrête aussitôt ; il repart quand elle s'en va.
      cadre.addEventListener('pointerenter', function (e) { if (e.pointerType === 'mouse') { survol = true; verifier(); } });
      cadre.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { survol = false; pause(400); } });
      // Un toucher du doigt l'arrête aussi, avant même que le doigt glisse.
      cadre.addEventListener('pointerdown', function (e) { if (e.pointerType !== 'mouse') pause(ATTENTE); });
      cadre.addEventListener('touchstart', function () { pause(ATTENTE); }, { passive: true });
      piste.addEventListener('wheel', function () { pause(ATTENTE); }, { passive: true });
      car.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches(':focus-visible')) { focus = true; verifier(); } });
      car.addEventListener('focusout', function () { focus = false; verifier(); });
      document.addEventListener('visibilitychange', verifier);

      // Il ne tourne que quand on le voit à l'écran ; un petit contrôle 4 fois par seconde met à jour
      // le compteur, charge les photos suivantes et relance après une pause.
      function controle() { verifier(); maj(); }
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          e.forEach(function (x) {
            var avant = vu;
            vu = x.isIntersecting && x.intersectionRatio >= 0.2;
            if (vu && !avant) { pause(600); clearInterval(tic); tic = setInterval(controle, 250); }
            if (!vu) { clearInterval(tic); tic = 0; verifier(); videos.forEach(function (vid) { vid.pause(); }); }
          });
        }, { threshold: [0, 0.25] }).observe(piste);
      } else {
        vu = true; tic = setInterval(controle, 250);
      }
    }

    // Sans animation (moins d'animations demandées) : la vidéo suit le défilement normal.
    if (!auto) car.querySelectorAll('[data-car-video]').forEach(function (vid) {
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
