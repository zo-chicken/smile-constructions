// Carrousel des photos de chantier : flèches, compteur, barre, filtres par type de travaux, vidéo en boucle.
// Il tourne tout seul, très lentement et sans fin (demande du fondateur, 04/12/2026) : la série de photos
// est recopiée à la suite, et quand la copie arrive à la place de l'original on revient d'un tour, sans
// que cela se voie. Il s'arrête dès qu'on passe la souris dessus ou qu'on le touche du doigt.
// Sans mouvement si l'appareil demande moins d'animations.
(function () {
  var reduit = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var VITESSE = 27;      // pixels par seconde : lent (18 au départ, +50 % à la demande du fondateur)
  var ATTENTE = 8000;    // après un toucher, une flèche ou un glissement du doigt, il repart au bout de 8 s
  var FIN = 1800;        // s'il y a trop peu de photos pour tourner (un filtre) : pause au bout, puis retour en fondu

  document.querySelectorAll('[data-car]').forEach(function (car) {
    var piste = car.querySelector('.car-piste'), cadre = car.querySelector('.car-cadre');
    var prec = car.querySelector('[data-car-prec]'), suiv = car.querySelector('[data-car-suiv]');
    var outI = car.querySelector('[data-car-i]'), outN = car.querySelector('[data-car-n]'), barre = car.querySelector('[data-car-barre]');
    var toutes = Array.prototype.slice.call(piste.querySelectorAll('.car-diapo'));
    var auto = !reduit;
    var copies = [];
    if (auto) {
      toutes.forEach(function (d) {
        var c = d.cloneNode(true);
        c.setAttribute('aria-hidden', 'true');
        c.removeAttribute('aria-label');
        c.setAttribute('data-copie', '');
        c.querySelectorAll('img').forEach(function (i) { i.loading = 'lazy'; });
        piste.appendChild(c);
        copies.push(c);
      });
    }
    // Chargement à la demande : une photo (ou sa copie) n'est téléchargée que lorsqu'elle arrive
    // à moins d'un écran de largeur de la zone visible, et seulement quand le carrousel approche de l'écran.
    var aCharger = Array.prototype.slice.call(piste.querySelectorAll('img[data-src]'));
    function charger(img) {
      if (img.dataset.srcset) { img.srcset = img.dataset.srcset; img.removeAttribute('data-srcset'); }
      if (img.dataset.src) { img.src = img.dataset.src; img.removeAttribute('data-src'); }
    }
    if ('IntersectionObserver' in window) {
      var proche = new IntersectionObserver(function (e) {
        e.forEach(function (x) { if (x.isIntersecting) { charger(x.target); proche.unobserve(x.target); } });
      }, { root: piste, rootMargin: '0px 100% 0px 100%' });
      var pres = new IntersectionObserver(function (e) {
        if (!e[0].isIntersecting) return;
        pres.disconnect();
        aCharger.forEach(function (img) { proche.observe(img); });
      }, { rootMargin: '600px 0px' });
      pres.observe(piste);
    } else {
      aCharger.forEach(charger);
    }

    // Défilement continu : le magnétisme des photos est coupé, sinon il ramènerait la piste en arrière.
    var aimant = auto ? 'none' : '';
    piste.style.scrollSnapType = aimant;

    function visibles() { return toutes.filter(function (d) { return !d.hidden; }); }
    function debut() { return parseFloat(getComputedStyle(piste).paddingLeft) || 0; }
    function maxi() { return piste.scrollWidth - piste.clientWidth; }
    // Longueur d'un tour : de la première photo visible à sa copie. 0 si la boucle n'est pas possible.
    function tour() {
      if (!auto) return 0;
      var v = visibles(); if (!v.length) return 0;
      var L = copies[toutes.indexOf(v[0])].offsetLeft - v[0].offsetLeft;
      return L > 0 && maxi() >= L ? L : 0;
    }
    function ramener() { // revient d'un tour quand on est dans la copie (invisible à l'œil)
      var L = tour();
      if (L) while (piste.scrollLeft >= L) piste.scrollLeft -= L;
      return L;
    }
    function courant() {
      var v = visibles(), L = tour(), x = piste.scrollLeft, i = 0;
      if (L) x = x % L;
      x += debut() + 2;
      for (var k = 0; k < v.length; k++) { if (v[k].offsetLeft <= x) i = k; }
      return i;
    }
    function maj() {
      var v = visibles(), L = tour();
      var fin = !L && piste.scrollLeft >= maxi() - 4;
      var i = fin ? v.length - 1 : courant();
      outI.textContent = v.length ? i + 1 : 0;
      outN.textContent = v.length;
      barre.style.width = (v.length ? ((i + 1) / v.length) * 100 : 0) + '%';
      prec.disabled = !L && piste.scrollLeft <= 4;
      suiv.disabled = fin;
    }

    // État du défilement automatique
    var pos = piste.scrollLeft, enCours = false, survol = false, focus = false;
    var pauseJusqua = 0, finDepuis = 0, fondu = false, glisse = false, boucleId = 0, dernier = null, repos = 0;
    function pause(ms) { pauseJusqua = Math.max(pauseJusqua, performance.now() + ms); }

    // Les flèches font glisser la piste elles-mêmes, et un clic pendant le trajet part de la photo visée.
    var cible = null, anim = 0;
    function glisser(vers) {
      vers = Math.max(0, Math.min(maxi(), vers));
      cancelAnimationFrame(anim);
      if (reduit) { piste.scrollLeft = vers; cible = null; maj(); return; }
      var de = piste.scrollLeft, t0 = null, duree = 480;
      glisse = true;
      piste.style.scrollSnapType = 'none';
      anim = requestAnimationFrame(function pas(t) {
        if (t0 === null) t0 = t;
        var k = Math.min(1, (t - t0) / duree), e = 1 - Math.pow(1 - k, 3);
        piste.scrollLeft = de + (vers - de) * e;
        if (k < 1) { anim = requestAnimationFrame(pas); return; }
        piste.style.scrollSnapType = aimant;
        piste.scrollLeft = vers;
        ramener();
        pos = piste.scrollLeft; cible = null; glisse = false; maj();
      });
    }
    function aller(i) {
      var v = visibles(), n = v.length; if (!n) return;
      pause(ATTENTE);
      var L = ramener();
      if (!L) { i = Math.max(0, Math.min(n - 1, i)); cible = i; glisser(v[i].offsetLeft - debut()); return; }
      var k = ((i % n) + n) % n, x = v[k].offsetLeft - debut();
      if (i >= n) x += L;                                  // après la dernière : on file vers la copie de la première
      else if (i < 0) piste.scrollLeft = piste.scrollLeft + L; // avant la première : on part de la copie
      cible = k;
      glisser(x);
    }
    function depart() { return cible === null ? courant() : cible; }
    prec.addEventListener('click', function () { aller(depart() - 1); });
    suiv.addEventListener('click', function () { aller(depart() + 1); });
    piste.addEventListener('scroll', function () {
      window.requestAnimationFrame(maj);
      if (!auto || glisse || fondu) return;
      // Si la piste bouge sans nous (doigt, molette, clavier), on laisse la main un moment.
      if (enCours ? Math.abs(piste.scrollLeft - pos) > 3 : performance.now() < pauseJusqua) {
        pause(ATTENTE);
        // Une fois le geste fini, on revient d'un tour si on est allé dans la copie.
        clearTimeout(repos);
        repos = setTimeout(function () { if (!glisse && !enCours) { ramener(); pos = piste.scrollLeft; } }, 200);
      }
    }, { passive: true });
    window.addEventListener('resize', maj);

    car.querySelectorAll('[data-car-f]').forEach(function (b) {
      b.addEventListener('click', function () {
        var f = b.getAttribute('data-car-f');
        car.querySelectorAll('[data-car-f]').forEach(function (o) { o.setAttribute('aria-pressed', o === b); });
        toutes.forEach(function (d, k) {
          d.hidden = !(f === 'tout' || d.getAttribute('data-cat') === f);
          if (copies[k]) copies[k].hidden = d.hidden;
        });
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
      cadre.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { survol = false; pause(400); } });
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
        var max = maxi(), L = tour();
        if (max <= 0) return;
        if (!enCours) { ramener(); pos = piste.scrollLeft; enCours = true; }
        pos += VITESSE * dt / 1000;
        if (L) {
          if (pos >= L) pos -= L;           // la copie a pris la place de l'original : on revient d'un tour
        } else if (pos >= max - 1) {        // trop peu de photos pour tourner : retour au début en fondu
          pos = max;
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
        }
        piste.scrollLeft = pos;
      };
      // Il ne tourne que quand on le voit à l'écran.
      if ('IntersectionObserver' in window) {
        new IntersectionObserver(function (e) {
          e.forEach(function (x) {
            cancelAnimationFrame(boucleId); dernier = null; enCours = false;
            if (x.isIntersecting && x.intersectionRatio >= 0.2) { pause(600); boucleId = requestAnimationFrame(boucle); }
          });
        }, { threshold: 0.25 }).observe(piste);
      } else {
        boucleId = requestAnimationFrame(boucle);
      }
    }

    // La vidéo tourne, sans le son, seulement quand on la voit (l'originale comme sa copie).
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
