/* =====================================================
   Abdi Cake & Cookies — animasi & slider hero
   1. Slider hero (kartu geser)  -> JavaScript biasa + CSS (tanpa library)
   2. Lapisan animasi            -> Lenis, GSAP + ScrollTrigger, Motion
   ===================================================== */

(function () {
    'use strict';

    var root = document.documentElement;
    var reduceMotion = window.matchMedia(
        '(prefers-reduced-motion: reduce)',
    ).matches;
    var navbar = document.getElementById('navbar');

    var fontsReady =
        document.fonts && document.fonts.ready
            ? document.fonts.ready
            : Promise.resolve();

    /* =====================================================
       UTIL — memecah teks judul menjadi kata (tetap menjaga <em>, <br>)
    ===================================================== */
    function splitWords(el) {
        function walk(node) {
            Array.prototype.slice
                .call(node.childNodes)
                .forEach(function (child) {
                    if (child.nodeType === 3) {
                        var frag = document.createDocumentFragment();

                        child.textContent
                            .split(/(\s+)/)
                            .forEach(function (part) {
                                if (!part) return;

                                if (/^\s+$/.test(part)) {
                                    frag.appendChild(
                                        document.createTextNode(' '),
                                    );
                                } else {
                                    var word = document.createElement('span');
                                    word.className = 'word';

                                    var inner = document.createElement('span');
                                    inner.className = 'word-inner';
                                    inner.textContent = part;

                                    word.appendChild(inner);
                                    frag.appendChild(word);
                                }
                            });

                        child.replaceWith(frag);
                    } else if (child.nodeType === 1 && child.tagName !== 'BR') {
                        walk(child);
                    }
                });
        }

        walk(el);
        return Array.prototype.slice.call(el.querySelectorAll('.word-inner'));
    }

    /* =====================================================
       NAVBAR — efek saat discroll
    ===================================================== */
    function onScroll() {
        if (navbar) navbar.classList.toggle('scrolled', window.scrollY > 20);
    }
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();

    /* =====================================================
       1. SLIDER HERO — kartu geser di kanan bawah
    ===================================================== */
    function initHeroSlider() {
        var hero = document.querySelector('[data-slider]');
        if (!hero) return;

        var INTERVAL = 6500; // jeda ganti slide otomatis (ms)

        var bgs = Array.prototype.slice.call(hero.querySelectorAll('.hero-bg'));
        var copies = Array.prototype.slice.call(
            hero.querySelectorAll('.slide-copy'),
        );
        var cards = Array.prototype.slice.call(
            hero.querySelectorAll('.slide-card'),
        );
        var cardsWrap = document.getElementById('heroCards');
        var counter = document.getElementById('heroCurrent');
        var bar = document.getElementById('heroBar');
        var prevBtn = document.getElementById('heroPrev');
        var nextBtn = document.getElementById('heroNext');
        var total = copies.length;

        // Pecah setiap judul jadi kata (untuk efek muncul per kata)
        copies.forEach(function (copy) {
            var title = copy.querySelector('.slide-title');
            if (!title) return;

            title.setAttribute(
                'aria-label',
                title.textContent.replace(/\s+/g, ' ').trim(),
            );

            splitWords(title).forEach(function (inner, i) {
                inner.style.transitionDelay = 0.3 + i * 0.08 + 's';
            });

            title.classList.add('is-split');
        });

        if (total < 2 || cards.length !== total) {
            hero.classList.add('is-ready');
            return;
        }

        var order = cards.map(function (_, i) {
            return i;
        }); // urutan kartu (index 0 = slide aktif)
        var current = 0;
        var busy = false;
        var timer = null;
        var leaveTimer = null;
        var inViewport = true;

        function pad(n) {
            return n < 10 ? '0' + n : String(n);
        }

        /* ---------- posisi kartu ---------- */
        function metrics() {
            var w = cards[0].offsetWidth;
            var gap =
                parseFloat(
                    getComputedStyle(cardsWrap).getPropertyValue('--card-gap'),
                ) || 16;
            return { step: w + gap, w: w };
        }

        function setCard(card, pos, m) {
            var isCurrent = pos === 0;
            var x = pos * m.step;
            var y = isCurrent ? -14 : 0;
            var s = isCurrent ? 1.05 : 0.95;

            card.style.transform =
                'translate(' + x + 'px,' + y + 'px) scale(' + s + ')';
            card.style.opacity = isCurrent ? '1' : '0.9';
            card.style.zIndex = String(total - pos);
            card.classList.toggle('is-current', isCurrent);
            card.setAttribute('aria-current', isCurrent ? 'true' : 'false');
        }

        // wrapCard = kartu yang "pindah ke belakang" (atau maju dari belakang)
        function layout(wrapCard, dir) {
            var m = metrics();

            cards.forEach(function (card, idx) {
                var pos = order.indexOf(idx);

                if (card === wrapCard) {
                    var from =
                        dir === 'next'
                            ? pos * m.step + m.step * 0.7
                            : -m.step * 0.8;

                    card.classList.add('no-anim');
                    card.style.opacity = '0';
                    card.style.transform =
                        'translate(' + from + 'px,0px) scale(0.9)';
                    void card.offsetWidth; // paksa browser menerapkan posisi awal
                    card.classList.remove('no-anim');
                }

                setCard(card, pos, m);
            });
        }

        /* ---------- ganti slide (background + teks) ---------- */
        function show(newIndex) {
            var old = current;
            if (old === newIndex) return;

            bgs[old].classList.remove('is-active');
            bgs[newIndex].classList.add('is-active');

            copies[old].classList.remove('is-active');
            copies[old].classList.add('is-leaving');

            copies[newIndex].classList.remove('is-leaving');
            copies[newIndex].classList.add('is-active');

            clearTimeout(leaveTimer);
            leaveTimer = setTimeout(function () {
                copies.forEach(function (c, i) {
                    if (i !== current) c.classList.remove('is-leaving');
                });
            }, 700);

            current = newIndex;
            if (counter) counter.textContent = pad(newIndex + 1);
        }

        function lock() {
            busy = true;
            setTimeout(function () {
                busy = false;
            }, 900);
        }

        function step(dir) {
            if (busy) return;
            lock();

            var wrapCard;

            if (dir === 'next') {
                var first = order.shift();
                order.push(first);
                wrapCard = cards[first];
            } else {
                var last = order.pop();
                order.unshift(last);
                wrapCard = cards[last];
            }

            layout(wrapCard, dir);
            show(order[0]);
            restartAutoplay();
        }

        function goTo(index) {
            if (busy || index === order[0]) return;

            if (order.indexOf(index) === 1) {
                // kartu tepat di sebelah -> geser satu langkah
                step('next');
                return;
            }

            lock();
            while (order[0] !== index) {
                order.push(order.shift());
            }

            layout(null);
            show(index);
            restartAutoplay();
        }

        /* ---------- autoplay ---------- */
        function stopAutoplay() {
            clearTimeout(timer);
            if (bar) bar.classList.remove('run');
        }

        function restartAutoplay() {
            stopAutoplay();
            if (reduceMotion || !inViewport || document.hidden) return;

            if (bar) {
                bar.style.animationDuration = INTERVAL + 'ms';
                void bar.offsetWidth;
                bar.classList.add('run');
            }

            timer = setTimeout(function () {
                step('next');
            }, INTERVAL);
        }

        /* ---------- event ---------- */
        if (nextBtn)
            nextBtn.addEventListener('click', function () {
                step('next');
            });
        if (prevBtn)
            prevBtn.addEventListener('click', function () {
                step('prev');
            });

        cards.forEach(function (card, idx) {
            card.addEventListener('click', function () {
                goTo(idx);
            });
        });

        // Jeda autoplay saat kursor di atas hero
        if (window.matchMedia('(hover: hover)').matches) {
            hero.addEventListener('mouseenter', stopAutoplay);
            hero.addEventListener('mouseleave', restartAutoplay);
        }

        // Geser (swipe) di layar sentuh
        var touchX = null;
        hero.addEventListener(
            'touchstart',
            function (e) {
                touchX = e.changedTouches[0].clientX;
            },
            { passive: true },
        );
        hero.addEventListener(
            'touchend',
            function (e) {
                if (touchX === null) return;
                var dx = e.changedTouches[0].clientX - touchX;
                touchX = null;
                if (Math.abs(dx) > 50) step(dx < 0 ? 'next' : 'prev');
            },
            { passive: true },
        );

        // Hentikan autoplay saat hero tidak terlihat / tab tidak aktif
        if ('IntersectionObserver' in window) {
            new IntersectionObserver(
                function (entries) {
                    inViewport = entries[0].isIntersecting;
                    if (inViewport) restartAutoplay();
                    else stopAutoplay();
                },
                { threshold: 0.25 },
            ).observe(hero);
        }
        document.addEventListener('visibilitychange', function () {
            if (document.hidden) stopAutoplay();
            else restartAutoplay();
        });

        // Hitung ulang posisi kartu saat ukuran layar berubah
        var resizeTimer;
        window.addEventListener('resize', function () {
            clearTimeout(resizeTimer);
            resizeTimer = setTimeout(function () {
                cards.forEach(function (c) {
                    c.classList.add('no-anim');
                });
                layout(null);
                void cardsWrap.offsetWidth;
                cards.forEach(function (c) {
                    c.classList.remove('no-anim');
                });
            }, 150);
        });

        // Tombol "Pesan ..." otomatis memilih menu di formulir
        document.addEventListener('click', function (e) {
            var pick = e.target.closest('.js-pick');
            if (!pick) return;

            var select = document.getElementById('menuChoice');
            var name = pick.getAttribute('data-menu');

            if (select && name) {
                for (var i = 0; i < select.options.length; i++) {
                    if (select.options[i].value === name) {
                        select.value = name;
                        break;
                    }
                }
            }
        });

        /* ---------- posisi awal (tanpa animasi) ---------- */
        cards.forEach(function (c) {
            c.classList.add('no-anim');
        });
        layout(null);
        void cardsWrap.offsetWidth;
        cards.forEach(function (c) {
            c.classList.remove('no-anim');
        });

        // Mulai animasi masuk teks hero, lalu aktifkan autoplay
        requestAnimationFrame(function () {
            hero.classList.add('is-ready');
        });
        setTimeout(restartAutoplay, 1500);
    }

    /* =====================================================
       2. LAPISAN ANIMASI (Lenis + GSAP + ScrollTrigger + Motion)
    ===================================================== */
    function initMotionLayer() {
        var gsap = window.gsap;
        var ScrollTrigger = window.ScrollTrigger;
        var animate = window.Motion.animate;
        var inView = window.Motion.inView;

        gsap.registerPlugin(ScrollTrigger);

        // ---------- PENGATURAN ----------
        var EASE_OUT = [0.22, 1, 0.36, 1];
        var SCRUB_TITLES = false; // true = judul muncul mengikuti gerakan scroll
        var canHover = window.matchMedia(
            '(hover: hover) and (pointer: fine)',
        ).matches;
        var lenis = null;

        // ---------- Lenis (smooth scroll) ----------
        if (window.Lenis) {
            lenis = new window.Lenis({
                duration: 1.15,
                easing: function (t) {
                    return Math.min(1, 1.001 - Math.pow(2, -10 * t));
                },
                smoothWheel: true,
            });

            lenis.on('scroll', ScrollTrigger.update);

            gsap.ticker.add(function (time) {
                lenis.raf(time * 1000);
            });
            gsap.ticker.lagSmoothing(0);
        }

        // Klik link anchor -> scroll halus lewat Lenis
        document.addEventListener('click', function (e) {
            var link = e.target.closest('a[href^="#"]');
            if (!link) return;

            var id = link.getAttribute('href');
            if (!id || id.length < 2) return;

            var target = document.querySelector(id);
            if (!target) return;

            e.preventDefault();

            var offset =
                id === '#home' ? 0 : -(navbar ? navbar.offsetHeight : 0);

            if (lenis) {
                lenis.scrollTo(target, { offset: offset, duration: 1.4 });
            } else {
                target.scrollIntoView({ behavior: 'smooth' });
            }
        });

        // ---------- Progress bar scroll ----------
        var progress = document.getElementById('scrollProgress');
        if (progress) {
            gsap.to(progress, {
                scaleX: 1,
                ease: 'none',
                scrollTrigger: { start: 0, end: 'max', scrub: 0.3 },
            });
        }

        // ---------- Judul muncul per kata saat discroll ----------
        function splitTitles() {
            document.querySelectorAll('.split-words').forEach(function (el) {
                el.setAttribute(
                    'aria-label',
                    el.textContent.replace(/\s+/g, ' ').trim(),
                );

                var words = splitWords(el);

                var trigger = SCRUB_TITLES
                    ? {
                          trigger: el,
                          start: 'top 90%',
                          end: 'top 45%',
                          scrub: 0.6,
                      }
                    : {
                          trigger: el,
                          start: 'top 88%',
                          toggleActions: 'play none none none',
                      };

                gsap.from(words, {
                    yPercent: 115,
                    opacity: 0,
                    duration: 0.9,
                    ease: SCRUB_TITLES ? 'none' : 'power4.out',
                    stagger: SCRUB_TITLES ? 0.12 : 0.07,
                    scrollTrigger: trigger,
                });

                el.classList.add('is-split');
            });
        }

        // ---------- Hero: elemen pendukung masuk + parallax background ----------
        function heroIntro() {
            var items = document.querySelectorAll('[data-hero]');
            if (!items.length) return;

            gsap.fromTo(
                items,
                { opacity: 0, y: 30 },
                {
                    opacity: 1,
                    y: 0,
                    duration: 1.1,
                    ease: 'power3.out',
                    stagger: 0.14,
                    delay: 0.2,
                    clearProps: 'transform',
                },
            );
        }

        function heroParallax() {
            var bgs = document.querySelector('.hero-bgs');
            if (bgs) {
                gsap.to(bgs, {
                    yPercent: 8,
                    ease: 'none',
                    scrollTrigger: {
                        trigger: '.hero',
                        start: 'top top',
                        end: 'bottom top',
                        scrub: true,
                    },
                });
            }

            gsap.to('.order-sparkle', {
                rotate: 90,
                duration: 6,
                ease: 'sine.inOut',
                yoyo: true,
                repeat: -1,
            });
        }

        // ---------- Counter angka ----------
        function counters() {
            document.querySelectorAll('[data-count]').forEach(function (el) {
                var end = parseFloat(el.getAttribute('data-count'));
                var suffix = el.getAttribute('data-suffix') || '';
                var state = { v: 0 };

                el.textContent = '0' + suffix;

                ScrollTrigger.create({
                    trigger: el,
                    start: 'top 92%',
                    once: true,
                    onEnter: function () {
                        gsap.to(state, {
                            v: end,
                            duration: 1.8,
                            ease: 'power2.out',
                            onUpdate: function () {
                                el.textContent = Math.round(state.v) + suffix;
                            },
                        });
                    },
                });
            });
        }

        // ---------- Animasi masuk card & blok (Motion) ----------
        var VIEW_MARGIN = '0px 0px -12% 0px';

        function finish(animation, el) {
            function lock() {
                el.style.opacity = '1';
                el.setAttribute('data-ready', '1');
            }

            if (
                animation &&
                animation.finished &&
                typeof animation.finished.then === 'function'
            ) {
                animation.finished.then(lock);
            } else {
                setTimeout(lock, 1500);
            }
        }

        function revealOne(el, delay, y) {
            inView(
                el,
                function () {
                    var a = animate(
                        el,
                        { opacity: [0, 1], y: [y, 0] },
                        { duration: 0.9, delay: delay, ease: EASE_OUT },
                    );
                    finish(a, el);
                },
                { margin: VIEW_MARGIN },
            );
        }

        function revealBlocks() {
            document.querySelectorAll('[data-reveal]').forEach(function (el) {
                var big =
                    el.classList.contains('order-card') ||
                    el.classList.contains('steps');
                revealOne(el, 0, big ? 56 : 30);
            });

            document
                .querySelectorAll('[data-stagger]')
                .forEach(function (group) {
                    var kids = Array.prototype.slice.call(group.children);
                    var cols =
                        getComputedStyle(group).gridTemplateColumns.split(' ')
                            .length || 1;

                    kids.forEach(function (kid, i) {
                        revealOne(kid, (i % cols) * 0.12, 50);
                    });
                });
        }

        // ---------- Efek hover (Motion) ----------
        function hoverEffects() {
            if (!canHover) return;

            document
                .querySelectorAll('.card, .menu-card, .testi-card')
                .forEach(function (card) {
                    var img = card.querySelector('.menu-image img');
                    var icon = card.querySelector('.icon-box');

                    card.addEventListener('mouseenter', function () {
                        if (card.getAttribute('data-ready') !== '1') return;

                        animate(
                            card,
                            { y: -8 },
                            { duration: 0.4, ease: EASE_OUT },
                        );
                        if (img)
                            animate(
                                img,
                                { scale: 1.08 },
                                { duration: 0.7, ease: EASE_OUT },
                            );
                        if (icon)
                            animate(
                                icon,
                                { scale: 1.1, rotate: -6 },
                                { duration: 0.45, ease: EASE_OUT },
                            );
                    });

                    card.addEventListener('mouseleave', function () {
                        if (card.getAttribute('data-ready') !== '1') return;

                        animate(
                            card,
                            { y: 0 },
                            { duration: 0.55, ease: EASE_OUT },
                        );
                        if (img)
                            animate(
                                img,
                                { scale: 1 },
                                { duration: 0.7, ease: EASE_OUT },
                            );
                        if (icon)
                            animate(
                                icon,
                                { scale: 1, rotate: 0 },
                                { duration: 0.5, ease: EASE_OUT },
                            );
                    });
                });

            document
                .querySelectorAll('.btn, .nav-button')
                .forEach(function (btn) {
                    btn.addEventListener('mouseenter', function () {
                        animate(
                            btn,
                            { scale: 1.04 },
                            { duration: 0.3, ease: EASE_OUT },
                        );
                    });
                    btn.addEventListener('mouseleave', function () {
                        animate(
                            btn,
                            { scale: 1 },
                            { duration: 0.4, ease: EASE_OUT },
                        );
                    });
                    btn.addEventListener('mousedown', function () {
                        animate(btn, { scale: 0.96 }, { duration: 0.15 });
                    });
                    btn.addEventListener('mouseup', function () {
                        animate(
                            btn,
                            { scale: 1.04 },
                            { duration: 0.25, ease: EASE_OUT },
                        );
                    });
                });
        }

        // ---------- Jalankan ----------
        try {
            splitTitles();
            heroIntro();
            heroParallax();
            counters();
            revealBlocks();
            hoverEffects();
            ScrollTrigger.refresh();
        } catch (err) {
            root.classList.remove('js');
            if (window.console) console.error('Animasi dinonaktifkan:', err);
        }

        window.addEventListener('load', function () {
            ScrollTrigger.refresh();
        });
    }

    /* =====================================================
       START
    ===================================================== */
    var hasLibs =
        window.gsap &&
        window.ScrollTrigger &&
        window.Motion &&
        typeof window.Motion.animate === 'function' &&
        typeof window.Motion.inView === 'function';

    // Tanpa library / gerakan dikurangi -> tampilkan halaman apa adanya
    if (!hasLibs || reduceMotion) {
        root.classList.remove('js');
    }

    fontsReady.then(function () {
        initHeroSlider();
        if (hasLibs && !reduceMotion) initMotionLayer();
    });
})();
