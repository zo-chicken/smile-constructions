/* Smile Constructions : pages (routage par #), en-tête qui devient une pilule vitrée,
   menu téléphone, curseurs avant/après, défilement doux, formulaire de maquette. */
(function(){
  var reduit=matchMedia('(prefers-reduced-motion: reduce)').matches;
  var vues=[].slice.call(document.querySelectorAll('[data-vue]'));
  var noms=vues.map(function(v){return v.dataset.vue});
  var top=document.querySelector('.top');
  var lenis=null;

  // ——— défilement doux ———
  if(window.Lenis&&!reduit){
    try{
      lenis=new Lenis({duration:1.1,smoothWheel:true,wheelMultiplier:1,touchMultiplier:1.2});
      (function raf(t){lenis.raf(t);requestAnimationFrame(raf)})(performance.now());
      lenis.on('scroll',etat);
    }catch(e){lenis=null}
  }
  function enHaut(){if(lenis){lenis.scrollTo(0,{immediate:true})}else{try{window.scrollTo({top:0,behavior:'instant'})}catch(e){window.scrollTo(0,0)}}}

  // ——— pages ———
  var courante=null;
  // La maison 3D (three.js, environ 600 Ko) ne se charge qu'en ouvrant sa page, pas au démarrage du site.
  var version=(document.currentScript&&document.currentScript.src.split('?')[1])||'';
  var trois=null;
  function charger3D(){
    if(trois||window.THREE||!document.querySelector('[data-maison3d]'))return;
    trois=true;
    var fichiers=['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js',
      'https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js',
      'js/maison3d.js'+(version?'?'+version:'')];
    (function suivant(i){
      if(i>=fichiers.length)return;
      var s=document.createElement('script');s.src=fichiers[i];
      s.onload=function(){suivant(i+1)};
      s.onerror=function(){trois=null};
      document.body.appendChild(s);
    })(0);
  }
  // Les photos des pages cachées n'ont pas leur adresse dans la page (data-src) : elles ne se
  // téléchargent qu'en ouvrant la page (celles du bas, à l'approche, grâce à loading="lazy").
  // Le carrousel gère les siennes.
  function reveler(v){
    v.querySelectorAll('img[data-src]').forEach(function(i){
      if(i.closest('.car-piste'))return;
      if(i.dataset.srcset){i.srcset=i.dataset.srcset;i.removeAttribute('data-srcset')}
      i.src=i.dataset.src;i.removeAttribute('data-src');
    });
  }
  // Deux façons de naviguer (05/12/2026) :
  // - site en ligne (<html data-routage="pages">, ajouté à la construction) : chaque page a sa vraie adresse
  //   (…/tous-travaux, …/realisations…) pour que Google voie chaque page ; un clic change de page sans
  //   recharger, comme avant ;
  // - Artifact et version d'origine : liens en « # » sur une seule adresse.
  var PAGES={accueil:'',services:'tous-travaux',realisations:'realisations','maquette-3d':'maison-3d',contact:'contact'};
  var parPages=document.documentElement.getAttribute('data-routage')==='pages';
  var racine=document.currentScript?new URL('../',document.currentScript.src.split('?')[0]).pathname:'/';
  function vueDuChemin(chemin){
    var rel=chemin.indexOf(racine)===0?chemin.slice(racine.length):chemin;
    rel=rel.replace(/\/+$/,'').replace(/\.html$/,'');
    if(rel===''||rel==='index'||rel==='blanc')return 'accueil';
    for(var k in PAGES)if(PAGES[k]===rel)return k;
    return null;
  }
  function vueDeLAdresse(){
    var h=(location.hash||'').replace('#','');
    if(noms.indexOf(h)>=0)return h;
    return (parPages&&vueDuChemin(location.pathname))||noms[0];
  }
  function vueDuLien(a){
    var href=a.getAttribute('href')||'';
    if(href.charAt(0)==='#'){var n=href.slice(1);return noms.indexOf(n)>=0?n:null}
    if(!parPages)return null;
    var u;try{u=new URL(a.href,location.href)}catch(e){return null}
    if(u.origin!==location.origin)return null;
    var v=vueDuChemin(u.pathname);return v&&noms.indexOf(v)>=0?v:null;
  }
  function adresseDe(v){return racine+PAGES[v]}
  if(parPages){
    document.addEventListener('click',function(e){
      if(e.defaultPrevented||e.button!==0||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)return;
      var a=e.target.closest&&e.target.closest('a[href]');if(!a||a.target)return;
      var v=vueDuLien(a);if(!v)return;
      e.preventDefault();
      if(location.pathname!==adresseDe(v)||location.hash)history.pushState(null,'',adresseDe(v));
      afficher();
    });
    window.addEventListener('popstate',afficher);
  }
  function afficher(){
    var h=vueDeLAdresse();
    // une ancienne adresse en « # » (lien partagé avant) devient la vraie adresse de la page
    if(parPages&&location.hash&&noms.indexOf(location.hash.slice(1))>=0)history.replaceState(null,'',adresseDe(h));
    if(h===courante)return;
    courante=h;
    if(h==='maquette-3d')charger3D();
    vues.forEach(function(v){
      var on=v.dataset.vue===h;
      v.hidden=!on;
      if(on)reveler(v);
      if(on&&!reduit){v.classList.remove('entre');void v.offsetWidth;v.classList.add('entre')}
    });
    document.querySelectorAll('[data-lien]').forEach(function(a){
      if(vueDuLien(a)===h)a.setAttribute('aria-current','page');else a.removeAttribute('aria-current');
    });
    var vueH=document.querySelector('[data-vue="'+h+'"]');
    if(vueH&&vueH.getAttribute('data-titre'))document.title=vueH.getAttribute('data-titre');
    document.body.dataset.page=h;
    fermerMenu();
    enHaut();
    etat();
    window.dispatchEvent(new Event('resize'));
    var titre=document.querySelector('[data-vue="'+h+'"] h1');
    if(titre){titre.setAttribute('tabindex','-1');try{titre.focus({preventScroll:true})}catch(e){}}
  }
  window.addEventListener('hashchange',afficher);

  // ——— en-tête : transparent sur le premier écran, puis pilule vitrée ———
  function etat(){
    var y=lenis?lenis.scroll:window.scrollY;
    if(top)top.classList.toggle('pilule',y>40);
  }
  window.addEventListener('scroll',etat,{passive:true});

  // ——— menu téléphone ———
  var burger=document.querySelector('.burger'),menu=document.querySelector('.menu-mobile');
  function fermerMenu(){if(!burger)return;burger.setAttribute('aria-expanded','false');document.body.classList.remove('menu-ouvert');if(lenis)lenis.start()}
  if(burger)burger.addEventListener('click',function(){
    var o=burger.getAttribute('aria-expanded')!=='true';
    burger.setAttribute('aria-expanded',o);document.body.classList.toggle('menu-ouvert',o);
    if(lenis){o?lenis.stop():lenis.start()}
  });
  document.addEventListener('keydown',function(e){if(e.key==='Escape')fermerMenu()});

  // ——— curseurs avant / après ———
  function curseur(el){
    var r=el.querySelector('input[type=range]');if(!r)return;
    function poser(v){v=Math.max(0,Math.min(100,v));el.style.setProperty('--p',v+'%');r.value=v}
    function depuis(x){var b=el.getBoundingClientRect();poser((x-b.left)/b.width*100)}
    // on ne fait glisser qu'en attrapant le bouton (le reste de l'image laisse défiler la page)
    var bouton=el.querySelector('.poignee,.prise,.rond');
    var tire=false,ecart=0;
    if(bouton){
      bouton.addEventListener('pointerdown',function(e){
        e.preventDefault();tire=true;el.classList.add('actif');
        var b=bouton.getBoundingClientRect();ecart=e.clientX-(b.left+b.width/2);
        try{bouton.setPointerCapture(e.pointerId)}catch(_){ }
      });
      bouton.addEventListener('pointermove',function(e){if(tire)depuis(e.clientX-ecart)});
      function lacher(){tire=false;el.classList.remove('actif')}
      bouton.addEventListener('pointerup',lacher);bouton.addEventListener('pointercancel',lacher);bouton.addEventListener('lostpointercapture',lacher);
    }
    r.addEventListener('input',function(){poser(+r.value)});
    el._poser=poser;poser(+r.value);
  }
  document.querySelectorAll('[data-aa]').forEach(curseur);

  // petit geste d'invitation sur le curseur du premier écran
  var h=document.querySelector('[data-aa][data-invite]');
  if(h&&h._poser&&!reduit){
    var base=+h.querySelector('input').value,t0=null;
    setTimeout(function(){requestAnimationFrame(function pas(t){if(!t0)t0=t;var k=Math.min(1,(t-t0)/1700);
      h._poser(base+Math.sin(k*Math.PI*2)*20*(1-k));if(k<1)requestAnimationFrame(pas)})},1000);
  }

  // ——— apparitions au défilement (le contenu reste lisible sans) ———
  // (demande du fondateur, 24/11/2026) : aucune apparition au défilement, tout est déjà en place.

  // ——— chiffres qui montent de 0 (demande du fondateur, 04/12/2026) ———
  // Les vrais chiffres sont écrits dans la page ; on part de 0 seulement si le compteur peut tourner,
  // et on compte quand le bloc arrive à l'écran, une seule fois.
  var comptes=[].slice.call(document.querySelectorAll('[data-compte]'));
  function ecrire(n){return String(n).replace(/\B(?=(\d{3})+(?!\d))/g,' ')}
  if(comptes.length&&!reduit&&'IntersectionObserver' in window){
    comptes.forEach(function(el){el.textContent='0'});
    var vus=new IntersectionObserver(function(e){
      e.forEach(function(x){
        if(!x.isIntersecting)return;
        vus.unobserve(x.target);
        var els=[].slice.call(x.target.querySelectorAll('[data-compte]')),t0=null,duree=2200;
        requestAnimationFrame(function pas(t){
          if(t0===null)t0=t;
          var k=Math.min(1,(t-t0)/duree),e2=k===1?1:1-Math.pow(2,-10*k);
          els.forEach(function(el){el.textContent=ecrire(Math.round(+el.dataset.compte*e2))});
          if(k<1)requestAnimationFrame(pas);
        });
      });
    },{threshold:.5});
    document.querySelectorAll('.x-chif').forEach(function(b){vus.observe(b)});
  }

  // ——— formulaire de maquette ———
  var f=document.getElementById('form');
  if(f)f.addEventListener('submit',function(e){e.preventDefault();document.getElementById('merci').hidden=false});

  // ——— bandeau des métiers : en pause hors écran ———
  if('IntersectionObserver' in window)document.querySelectorAll('.ruban').forEach(function(rb){
    new IntersectionObserver(function(e){rb.classList.toggle('pause',!e[0].isIntersecting)}).observe(rb);
  });

  afficher();

  // ——— pages instantanées (04/12/2026) ———
  // Une fois la page d'arrivée affichée et le téléphone au repos, on télécharge discrètement le haut des
  // autres pages (en-têtes, premiers avant/après, étapes). En ouvrant une page, ses photos sont déjà là.
  // Rien n'est fait si l'appareil demande d'économiser les données.
  var cnx=navigator.connection||{};
  function auRepos(f){if(window.requestIdleCallback)requestIdleCallback(f,{timeout:4000});else setTimeout(f,1500)}
  function precharger(){
    if(cnx.saveData||/2g/.test(cnx.effectiveType||''))return;
    vues.forEach(function(v){
      if(!v.hidden)return;
      [].slice.call(v.querySelectorAll('img[data-src]')).filter(function(i){return !i.closest('.car-piste')}).slice(0,4).forEach(function(i){
        var im=new Image();
        if(i.sizes)im.sizes=i.sizes;
        if(i.dataset.srcset)im.srcset=i.dataset.srcset;
        im.src=i.dataset.src;
      });
    });
    // sur ordinateur, la maison 3D aussi
    if(matchMedia('(pointer: fine)').matches&&!window.THREE&&window.fetch){
      ['https://cdn.jsdelivr.net/npm/three@0.147.0/build/three.min.js','https://cdn.jsdelivr.net/npm/three@0.147.0/examples/js/controls/OrbitControls.js'].forEach(function(u){fetch(u,{mode:'cors'}).catch(function(){})});
    }
  }
  window.addEventListener('load',function(){setTimeout(function(){auRepos(precharger)},2500)});

  // ——— visites suivantes : le site reste en mémoire sur l'appareil (sw.js, publié avec le site) ———
  if('serviceWorker' in navigator&&location.protocol==='https:'&&window.top===window.self){
    window.addEventListener('load',function(){navigator.serviceWorker.register('sw.js').catch(function(){})});
  }

  window.SmileSite={curseur:curseur,lenis:lenis};
})();
