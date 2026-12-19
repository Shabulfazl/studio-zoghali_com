(function (window, $) {
    'use strict';

    const STORAGE_KEY = 'sz_order_flow_state';

    // دیتای شعب (در وردپرس از wp_localize_script یا REST API تزریق می‌شود)
    const BRANCHES = [
        {
            id: 'central',
            name: 'شعبه مرکزی',
            address: 'تهران، اندرزگو، نبش خیابان سلیمی شمالی',
            lat: 35.7245,
            lng: 51.4215,
            isOpen: true,
            eta: '20-30 دقیقه',
            image: 'assets/images/Burger-1.png',
            menuUrl: 'order-menu.html?branch=central'
        },
        {
            id: 'east',
            name: 'شعبه شرق',
            address: 'تهران، تهرانپارس، بلوار فرجام شرقی',
            lat: 35.7448,
            lng: 51.3762,
            isOpen: false,
            eta: '20-30 دقیقه',
            image: 'assets/images/Burger-2.png',
            menuUrl: 'order-menu.html?branch=east'
        },
        {
            id: 'west',
            name: 'شعبه غرب',
            address: 'تهران، شهرک غرب، بلوار دادمان',
            lat: 35.7362,
            lng: 51.3988,
            isOpen: true,
            eta: '20-30 دقیقه',
            image: 'assets/images/Pizza-1.png',
            menuUrl: 'order-menu.html?branch=west'
        }
    ];

    const DEFAULT_USER_POS = { lat: 35.7318, lng: 51.4045 };

    const OrderFlow = {
        branches: BRANCHES,
        userPos: { ...DEFAULT_USER_POS },
        selectedBranchId: null,
        map: null,
        userMarker: null,
        branchMarkers: {},
        toastTimer: null,

        toFaDigits(value) {
            return String(value).replace(/\d/g, (d) => '۰۱۲۳۴۵۶۷۸۹'[d]);
        },

        calcDistanceKm(lat1, lng1, lat2, lng2) {
            const toRad = (deg) => (deg * Math.PI) / 180;
            const R = 6371;
            const dLat = toRad(lat2 - lat1);
            const dLng = toRad(lng2 - lng1);
            const a =
                Math.sin(dLat / 2) ** 2 +
                Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
            return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
        },

        getState() {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
            } catch (e) {
                return {};
            }
        },

        saveState(patch) {
            const next = { ...this.getState(), ...patch };
            localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
            return next;
        },

        getBranchesWithDistance() {
            return this.branches.map((b) => ({
                ...b,
                distance: this.calcDistanceKm(this.userPos.lat, this.userPos.lng, b.lat, b.lng)
            }));
        },

        getNearestOpenBranch() {
            const sorted = this.getBranchesWithDistance()
                .filter((b) => b.isOpen)
                .sort((a, b) => a.distance - b.distance);
            return sorted[0] || this.branches[0];
        },

        // قابل فراخوانی در صفحات بعدی Flow (منو، سبد خرید و تسویه)
        getActiveBranch() {
            const saved = this.getState();
            const found = this.branches.find((b) => b.id === saved.branchId && b.isOpen);
            return found || this.getNearestOpenBranch();
        },

        showToast(msg) {
            const $toast = $('#flowToast');
            if (!$toast.length) return;
            $toast.text(msg).prop('hidden', false);
            clearTimeout(this.toastTimer);
            this.toastTimer = setTimeout(() => $toast.prop('hidden', true), 2800);
        },

        /* ---------------- 01. Branch Selection Module ---------------- */
        initBranchPage() {
            if (!$('[data-flow-page="branch"]').length) return;

            const saved = this.getState();
            if (saved.userPos && saved.userPos.lat && saved.userPos.lng) {
                this.userPos = saved.userPos;
            }

            // انتخاب شعبه ذخیره‌شده یا به‌صورت پیش‌فرض نزدیک‌ترین شعبه باز
            const initialBranch = this.branches.find((b) => b.id === saved.branchId && b.isOpen) || this.getNearestOpenBranch();
            this.selectedBranchId = initialBranch.id;

            this.initMap();
            this.renderBranchList();
            this.bindBranchEvents();
        },

        createBranchIcon(branch, isSelected) {
            const stateClass = branch.isOpen ? '' : 'is-closed';
            const selectedClass = isSelected ? 'is-selected' : '';
            const dotClass = branch.isOpen ? 'branch-card__dot--open' : 'branch-card__dot--closed';
            const stateLabel = branch.isOpen ? 'باز' : 'بسته';

            const html = `
        <div class="map-branch-pin ${stateClass} ${selectedClass}" data-branch-id="${branch.id}">
          <span class="map-branch-pin__badge">
            <svg viewBox="0 0 24 24"><path d="M3 9h18l-1.5-5h-15zM5 9v11h14V9M9 20v-6h6v6"/></svg>
          </span>
          <div class="map-branch-pin__info">
            <span class="map-branch-pin__name">${branch.name}</span>
            <span class="map-branch-pin__state"><span class="branch-card__dot ${dotClass}"></span>${stateLabel}</span>
          </div>
        </div>`;

            return L.divIcon({
                className: 'sz-leaflet-icon',
                html: html,
                iconSize: [138, 48],
                iconAnchor: [69, 52]
            });
        },

        createUserIcon() {
            const html = `
        <div class="map-user-pin">
          <svg viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg">
            <path d="M20 2C10.06 2 2 10.06 2 20c0 12.6 15.6 24.4 17.1 25.5a1.5 1.5 0 0 0 1.8 0C22.4 44.4 38 32.6 38 20 38 10.06 29.94 2 20 2Z" fill="#d4141c"/>
            <circle cx="20" cy="19" r="7" fill="#ffffff"/>
          </svg>
        </div>`;

            return L.divIcon({
                className: 'sz-leaflet-icon',
                html: html,
                iconSize: [42, 46],
                iconAnchor: [21, 44]
            });
        },

        initMap() {
            const mapEl = document.getElementById('branchMap');
            if (!mapEl || typeof L === 'undefined') return;

            this.map = L.map(mapEl, {
                center: [this.userPos.lat, this.userPos.lng],
                zoom: 13,
                zoomControl: false
            });

            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap'
            }).addTo(this.map);

            // پین موقعیت کاربر (قابل جابه‌جایی روی نقشه)
            this.userMarker = L.marker([this.userPos.lat, this.userPos.lng], {
                icon: this.createUserIcon(),
                draggable: true,
                zIndexOffset: 200
            }).addTo(this.map);

            this.userMarker.on('dragend', () => {
                const pos = this.userMarker.getLatLng();
                this.updateUserLocation(pos.lat, pos.lng, true);
            });

            this.map.on('click', (e) => {
                this.updateUserLocation(e.latlng.lat, e.latlng.lng, true);
            });

            // مارکر شعب روی نقشه
            this.branches.forEach((branch) => {
                const marker = L.marker([branch.lat, branch.lng], {
                    icon: this.createBranchIcon(branch, branch.id === this.selectedBranchId),
                    zIndexOffset: branch.isOpen ? 100 : 50
                }).addTo(this.map);

                marker.on('click', () => this.selectBranch(branch.id, false));
                this.branchMarkers[branch.id] = marker;
            });
        },

        updateUserLocation(lat, lng, autoPickNearest) {
            this.userPos = { lat, lng };
            if (this.userMarker) this.userMarker.setLatLng([lat, lng]);
            this.saveState({ userPos: this.userPos });

            if (autoPickNearest) {
                const nearest = this.getNearestOpenBranch();
                this.selectedBranchId = nearest.id;
                this.showToast(`نزدیک‌ترین شعبه باز: ${nearest.name}`);
            }

            this.refreshMapMarkers();
            this.renderBranchList();
        },

        refreshMapMarkers() {
            this.branches.forEach((branch) => {
                const marker = this.branchMarkers[branch.id];
                if (marker) {
                    marker.setIcon(this.createBranchIcon(branch, branch.id === this.selectedBranchId));
                }
            });
        },

        renderBranchList() {
            const $list = $('#branchList');
            if (!$list.length) return;

            const listHtml = this.getBranchesWithDistance()
                .map((branch) => {
                    const isSelected = branch.id === this.selectedBranchId;
                    const closedClass = branch.isOpen ? '' : 'is-closed';
                    const selectedClass = isSelected ? 'is-selected' : '';
                    const dotClass = branch.isOpen ? 'branch-card__dot--open' : 'branch-card__dot--closed';
                    const statusText = branch.isOpen ? 'باز' : 'بسته';
                    const distText = this.toFaDigits(branch.distance.toFixed(1));
                    const etaText = this.toFaDigits(branch.eta);

                    return `
            <button type="button" class="branch-card ${closedClass} ${selectedClass}" data-branch-id="${branch.id}" aria-pressed="${isSelected}">
              <img class="branch-card__thumb" src="${branch.image}" alt="${branch.name}" width="82" height="82">
              <div class="branch-card__body">
                <h2 class="branch-card__name">${branch.name}</h2>
                <p class="branch-card__addr">${branch.address}</p>
                <div class="branch-card__meta">
                  <span class="branch-card__status"><span class="branch-card__dot ${dotClass}"></span>${statusText}</span>
                  <span>${distText} فاصله</span>
                  <span>${etaText}</span>
                </div>
              </div>
              <span class="branch-card__radio" aria-hidden="true">
                <svg class="icon"><use href="#i-check"/></svg>
              </span>
            </button>`;
                })
                .join('');

            $list.html(listHtml);
        },

        selectBranch(branchId, panToBranch) {
            const branch = this.branches.find((b) => b.id === branchId);
            if (!branch) return;

            if (panToBranch && this.map) {
                this.map.flyTo([branch.lat, branch.lng], 14, { duration: 0.45 });
            }

            if (!branch.isOpen) {
                this.showToast(`${branch.name} در حال حاضر بسته است؛ لطفاً از شعب باز انتخاب کنید.`);
                return;
            }

            this.selectedBranchId = branch.id;
            this.saveState({ branchId: branch.id });
            this.refreshMapMarkers();
            this.renderBranchList();
        },

        bindBranchEvents() {
            // انتخاب کارت شعبه
            $(document).on('click', '.branch-card', (e) => {
                const id = $(e.currentTarget).data('branch-id');
                this.selectBranch(id, true);
            });

            // دکمه موقعیت فعلی کاربر
            $('#locateMeBtn').on('click', (e) => {
                const $btn = $(e.currentTarget);
                if (!navigator.geolocation) {
                    this.showToast('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.');
                    return;
                }
                $btn.addClass('is-loading');
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        $btn.removeClass('is-loading');
                        this.updateUserLocation(pos.coords.latitude, pos.coords.longitude, true);
                        if (this.map) this.map.flyTo([pos.coords.latitude, pos.coords.longitude], 14, { duration: 0.6 });
                    },
                    () => {
                        $btn.removeClass('is-loading');
                        this.showToast('دسترسی به موقعیت مکانی داده نشد؛ پین را روی نقشه جابه‌جا کنید.');
                    },
                    { enableHighAccuracy: true, timeout: 8000 }
                );
            });

            // باز و بسته کردن کشوی موبایل با کلیک روی دستگیره
            $('#sheetHandle').on('click', () => {
                $('#branchPanel').toggleClass('is-expanded');
                if (this.map) setTimeout(() => this.map.invalidateSize(), 300);
            });

            // ادامه به صفحه منوی شعبه (با fallback خودکار به نزدیک‌ترین شعبه باز)
            $('#confirmBranchBtn').on('click', () => {
                const branch =
                    this.branches.find((b) => b.id === this.selectedBranchId && b.isOpen) ||
                    this.getNearestOpenBranch();

                this.saveState({ branchId: branch.id, branchName: branch.name, userPos: this.userPos });
                window.location.href = branch.menuUrl;
            });

            $(window).on('resize', () => {
                if (this.map) this.map.invalidateSize();
            });
        },

        /* ---------------- 02. Branch Menu Module (UI Only) ---------------- */
        initMenuPage() {
            if (!$('[data-flow-page="menu"]').length) return;

            // اسلایدر بنرها: دسکتاپ ۲تایی، موبایل تک‌ستونه (با افزودن بنر ۳ و ۴ خودکار اسلاید می‌شود)
            if (typeof Swiper !== 'undefined' && document.getElementById('menuBanners')) {
                new Swiper('#menuBanners', {
                    slidesPerView: 1,
                    spaceBetween: 12,
                    grabCursor: true,
                    watchOverflow: true,
                    breakpoints: {
                        768: { slidesPerView: 2, spaceBetween: 16 }
                    }
                });
            }

            // دراپ‌داون اختصاصی انتخاب شعبه
            const $dd = $('#branchDropdown');
            const $trigger = $dd.find('.branch-dd__trigger');

            function closeDropdown() {
                $dd.removeClass('is-open');
                $trigger.attr('aria-expanded', 'false');
            }

            $trigger.on('click', (e) => {
                e.stopPropagation();
                const isOpen = $dd.toggleClass('is-open').hasClass('is-open');
                $trigger.attr('aria-expanded', String(isOpen));
            });

            $(document).on('click', (e) => {
                if (!$(e.target).closest('#branchDropdown').length) closeDropdown();
            });

            $(document).on('keydown', (e) => {
                if (e.key === 'Escape') closeDropdown();
            });
        },

        /* ---------------- 03. Product Details Module (UI Only) ---------------- */
        initProductPage() {
            if (!$('[data-flow-page="product"]').length) return;

            // 1. گالری تصویر محصول (دسکتاپ)
            const $mainImg = $('#productMainImg');
            const $thumbs = $('.product-gallery__thumb');
            let activeThumbIdx = 0;

            function setGalleryIndex(index) {
                if (!$thumbs.length) return;
                activeThumbIdx = (index + $thumbs.length) % $thumbs.length;
                const $target = $thumbs.eq(activeThumbIdx);
                $thumbs.removeClass('is-active').attr('aria-pressed', 'false');
                $target.addClass('is-active').attr('aria-pressed', 'true');
                $mainImg.attr('src', $target.data('src'));
            }

            $thumbs.on('click', function () { setGalleryIndex($(this).index()); });
            $('#galleryPrev').on('click', () => setGalleryIndex(activeThumbIdx - 1));
            $('#galleryNext').on('click', () => setGalleryIndex(activeThumbIdx + 1));

            // 2. شمارنده تعداد (+ / -) و دکمه علاقه‌مندی
            const $qtyInput = $('#productQty');
            $('#qtyPlus').on('click', () => {
                const val = parseInt($qtyInput.val(), 10) || 1;
                $qtyInput.val(val + 1);
            });
            $('#qtyMinus').on('click', () => {
                const val = parseInt($qtyInput.val(), 10) || 1;
                if (val > 1) $qtyInput.val(val - 1);
            });

            $('#productLikeBtn').on('click', function () {
                const isLiked = $(this).toggleClass('is-active').hasClass('is-active');
                $(this).attr('aria-pressed', String(isLiked));
            });

            // 3. اسلایدر نظرات در دسکتاپ (Free Mode) و لیست عمودی در موبایل
            const reviewsEl = document.getElementById('productReviewsSwiper');
            let reviewsSwiper = null;
            const mqDesktop = window.matchMedia('(min-width: 992px)');

            function syncReviewsSwiper() {
                if (!reviewsEl || typeof Swiper === 'undefined') return;
                if (mqDesktop.matches && !reviewsSwiper) {
                    reviewsSwiper = new Swiper(reviewsEl, {
                        slidesPerView: 'auto',
                        spaceBetween: 12,
                        freeMode: { enabled: true, momentum: true, sticky: false },
                        grabCursor: true
                    });
                } else if (!mqDesktop.matches && reviewsSwiper) {
                    reviewsSwiper.destroy(true, true);
                    reviewsSwiper = null;
                }
            }

            syncReviewsSwiper();
            mqDesktop.addEventListener('change', syncReviewsSwiper);
        },

        /* ---------------- 04. Cart Page Module (UI Only) ---------------- */
        initCartPage() {
            if (!$('[data-flow-page="cart"]').length) return;

            // اسلایدر محصولات پیشنهادی (در موبایل اسکرول آزاد با نمایش ۲.۱ کارت، در دسکتاپ ۳ کارت با دکمه قبلی/بعدی)
            if (typeof Swiper !== 'undefined' && document.getElementById('cartSuggestedSwiper')) {
                new Swiper('#cartSuggestedSwiper', {
                    slidesPerView: 'auto',
                    spaceBetween: 12,
                    freeMode: { enabled: true, momentum: true, sticky: false },
                    grabCursor: true,
                    navigation: {
                        prevEl: '#cartSugPrev',
                        nextEl: '#cartSugNext'
                    },
                    breakpoints: {
                        992: {
                            slidesPerView: 3,
                            spaceBetween: 14,
                            freeMode: false
                        }
                    }
                });
            }

            // کنترلر ظاهری + / - (در وردپرس به ایونت AJAX آپدیت سبد ووکامرس وصل می‌شود)
            $(document).on('click', '.js-cart-qty-plus, .js-cart-qty-minus', function () {
                const $btn = $(this);
                const $input = $btn.closest('.qty-stepper').find('.qty-stepper__input');
                const current = parseInt($input.val(), 10) || 1;
                const next = $btn.hasClass('js-cart-qty-plus') ? current + 1 : Math.max(1, current - 1);
                $input.val(next).trigger('change');
            });
        },

        /* ---------------- 05. Checkout Page Module (UI Only) ---------------- */
        initCheckoutPage() {
            if (!$('[data-flow-page="checkout"]').length) return;

            $(document).on('change', '.delivery-opt__input', function () {
                const $opts = $('.delivery-opt');
                $opts.removeClass('is-selected');
                $(this).closest('.delivery-opt').addClass('is-selected');
            });
        },

        /* ---------------- 06. Order Address Selection + Shared Modal ---------------- */
        initAddressPage() {
            if (!$('[data-flow-page="address"]').length) return;

            $(document).on('change', '.addr-opt__input', function () {
                $('.addr-opt').removeClass('is-selected');
                $(this).closest('.addr-opt').addClass('is-selected');
            });

            const modalEl = document.getElementById('addressModal');
            if (!modalEl || typeof bootstrap === 'undefined') return;

            const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
            const $form = $('#addressForm');
            const $titleText = $('#addressModalTitleText');
            const $submitText = $('#addressSubmitText');
            const $deleteBtn = $('#addressDeleteBtn');
            const $error = $('#addressFormError');
            const $pin = $('#addressPickerPin');
            const $stage = $('#addressPickerStage');
            let mapZoom = 1;

            function setPin(xPct, yPct) {
                const x = Math.max(8, Math.min(92, Number(xPct) || 50));
                const y = Math.max(15, Math.min(88, Number(yPct) || 50));
                $pin.css({ left: x + '%', top: y + '%' });
                $('#addrPinX').val(x.toFixed(1));
                $('#addrPinY').val(y.toFixed(1));
            }

            function applyZoom(delta) {
                mapZoom = Math.max(1, Math.min(2, +(mapZoom + delta).toFixed(2)));
                $stage.css('transform', `scale(${mapZoom})`);
            }

            function syncChips(val) {
                $('.addr-chip').each(function () {
                    $(this).toggleClass('is-active', $(this).data('title') === val);
                });
            }

            function resetModal() {
                $form[0].reset();
                $error.prop('hidden', true).text('');
                mapZoom = 1;
                $stage.css('transform', 'scale(1)');
                setPin(50, 50);
                syncChips('');
            }

            $('#addressPicker').on('click', function (e) {
                if ($(e.target).closest('.address-picker__controls').length) return;
                const rect = this.getBoundingClientRect();
                setPin(((e.clientX - rect.left) / rect.width) * 100, ((e.clientY - rect.top) / rect.height) * 100);
            });

            $(document).on('click', '.js-map-zoom-in', () => applyZoom(0.25));
            $(document).on('click', '.js-map-zoom-out', () => applyZoom(-0.25));

            $(document).on('click', '.js-addr-locate', function () {
                const $btns = $('.js-addr-locate');
                if (!navigator.geolocation) return;
                $btns.addClass('is-loading');
                navigator.geolocation.getCurrentPosition(
                    (pos) => {
                        $btns.removeClass('is-loading');
                        $('#addrLat').val(pos.coords.latitude.toFixed(6));
                        $('#addrLng').val(pos.coords.longitude.toFixed(6));
                        setPin(50, 50);
                    },
                    () => $btns.removeClass('is-loading'),
                    { enableHighAccuracy: true, timeout: 8000 }
                );
            });

            $(document).on('click', '.addr-chip', function () {
                const val = $(this).data('title');
                $('#addrTitleInput').val(val);
                syncChips(val);
            });

            $(document).on('click', '.js-address-add', function () {
                resetModal();
                $titleText.text('افزودن آدرس جدید');
                $submitText.text('ادامه و پرداخت');
                $deleteBtn.prop('hidden', true);
                modal.show();
            });

            $(document).on('click', '.js-address-edit', function (e) {
                e.preventDefault();
                e.stopPropagation();
                resetModal();

                const $card = $(this).closest('.addr-opt');
                const title = $.trim($card.find('.addr-opt__title').text());
                const text = $.trim($card.find('.addr-opt__text').text());

                $('#addrProvinceInput').val($card.attr('data-province') || 'تهران');
                $('#addrCityInput').val($card.attr('data-city') || 'تهران');
                $('#addrTitleInput').val(title);
                $('#addrTextInput').val(text);
                $('#addrPlaqueInput').val($card.attr('data-plaque') || '');
                $('#addrFloorInput').val($card.attr('data-floor') || '');
                $('#addrUnitInput').val($card.attr('data-unit') || '');
                $('#addrPostalInput').val($card.attr('data-postal') || '');
                $('#addrReceiverInput').val($card.attr('data-receiver') || '');
                $('#addrPhoneInput').val($card.attr('data-phone') || '');
                $('#addrCurrentInput').prop('checked', $card.find('.addr-opt__badge').length > 0);
                setPin($card.attr('data-pin-x') || 50, $card.attr('data-pin-y') || 50);
                syncChips(title);

                $titleText.text('ویرایش آدرس');
                $submitText.text('ذخیره تغییرات');
                $deleteBtn.prop('hidden', false);
                modal.show();
            });

            $(document).on('click', '.js-address-delete', function (e) {
                e.preventDefault();
                e.stopPropagation();
            });

            $form.on('submit', function (e) {
                e.preventDefault();
                if (!$.trim($('#addrTitleInput').val()) || !$.trim($('#addrTextInput').val())) {
                    $error.text('لطفاً عنوان و آدرس کامل را وارد کنید.').prop('hidden', false);
                    return;
                }
                $error.prop('hidden', true);
                modal.hide();
            });
        },

        /* ---------------- 07. Order Tracking Street-Following Route Map ---------------- */
        initTrackingPage() {
            const mapEl = document.getElementById('trackingMap');
            if (!mapEl || typeof L === 'undefined') return;

            const branchPos = [parseFloat(mapEl.dataset.branchLat) || 35.7245, parseFloat(mapEl.dataset.branchLng) || 51.4342];
            const destPos = [parseFloat(mapEl.dataset.destLat) || 35.7308, parseFloat(mapEl.dataset.destLng) || 51.4045];
            const branchLabel = mapEl.dataset.branchLabel || 'شعبه مرکزی';
            const destLabel = mapEl.dataset.destLabel || 'مقصد ارسال';
            const destIcon = mapEl.dataset.destIcon || 'pin';
            const routeStyle = mapEl.dataset.routeStyle || 'solid'; // 'solid' | 'dashed'
            const routeColor = mapEl.dataset.routeColor || '#d4141c';
            const showCourier = mapEl.dataset.showCourier === 'true';
            const courierProgress = Math.max(0.05, Math.min(0.95, parseFloat(mapEl.dataset.courierProgress) || 0.32));

            // نقاط خیابانی پیش‌فرض (پشتیبان در صورت قطع بودن یا فیلتر بودن سرویس مسیریابی)
            const FALLBACK_STREET_ROUTE = [
                branchPos,
                [35.7249, 51.4301],
                [35.7253, 51.4258],
                [35.7258, 51.4198],
                [35.7267, 51.4106],
                [35.7302, 51.4103],
                destPos
            ];

            const ICONS = {
                store: '<svg viewBox="0 0 24 24"><path d="M3 9h18l-1.5-5h-15zM5 9v11h14V9M9 20v-6h6v6"/></svg>',
                home: '<svg viewBox="0 0 24 24"><path d="M3 9.5 12 3l9 6.5V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/><path d="M9 21v-7h6v7"/></svg>',
                courier: '<svg viewBox="0 0 24 24"><circle cx="6.5" cy="17.5" r="2.5"/><circle cx="17.5" cy="17.5" r="2.5"/><path d="M9 17.5h6M17.5 15l-2-6H12M14 9h3l2 3v3M5 12h6v5.5"/></svg>',
                pin: '<svg viewBox="0 0 24 24"><circle cx="12" cy="10" r="3.5" fill="currentColor" stroke="none"/></svg>'
            };

            function makePin(label, iconSvg) {
                return L.divIcon({
                    className: 'sz-leaflet-icon',
                    html: `<div class="flow-pin"><span class="flow-pin__label">${label}</span><span class="flow-pin__drop">${iconSvg}</span><span class="flow-pin__dot"></span></div>`,
                    iconSize: [110, 74],
                    iconAnchor: [55, 70]
                });
            }

            function makeCourierPin() {
                return L.divIcon({
                    className: 'sz-leaflet-icon',
                    html: `<div class="flow-courier-pin">${ICONS.courier}</div>`,
                    iconSize: [40, 40],
                    iconAnchor: [20, 20]
                });
            }

            // محاسبه نقطه دقیق روی طول مسیر خیابانی برای قرار دادن پین پیک
            function pointAlongRoute(coords, ratio) {
                if (!coords || coords.length < 2) return branchPos;
                let total = 0;
                const segs = [];
                for (let i = 0; i < coords.length - 1; i++) {
                    const dx = coords[i + 1][0] - coords[i][0];
                    const dy = coords[i + 1][1] - coords[i][1];
                    const len = Math.hypot(dx, dy);
                    segs.push(len);
                    total += len;
                }
                let target = total * ratio;
                for (let i = 0; i < segs.length; i++) {
                    if (target <= segs[i] || i === segs.length - 1) {
                        const t = segs[i] ? target / segs[i] : 0;
                        return [
                            coords[i][0] + (coords[i + 1][0] - coords[i][0]) * t,
                            coords[i][1] + (coords[i + 1][1] - coords[i][1]) * t
                        ];
                    }
                    target -= segs[i];
                }
                return coords[0];
            }

            const map = L.map(mapEl, { zoomControl: false, scrollWheelZoom: false });
            L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
                maxZoom: 19,
                attribution: '&copy; OpenStreetMap'
            }).addTo(map);

            L.marker(branchPos, { icon: makePin(branchLabel, ICONS.store), zIndexOffset: 100 }).addTo(map);
            L.marker(destPos, { icon: makePin(destLabel, ICONS[destIcon] || ICONS.pin), zIndexOffset: 100 }).addTo(map);

            let routeLayer = null;
            let courierMarker = null;
            let currentBounds = L.latLngBounds([branchPos, destPos]).pad(0.35);

            function renderRoute(coords) {
                if (routeLayer) map.removeLayer(routeLayer);
                routeLayer = L.polyline(coords, {
                    color: routeColor,
                    weight: routeStyle === 'dashed' ? 3 : 4,
                    dashArray: routeStyle === 'dashed' ? '7 7' : null,
                    lineJoin: 'round',
                    lineCap: 'round',
                    opacity: 0.92
                }).addTo(map);

                if (showCourier) {
                    const cLat = parseFloat(mapEl.dataset.courierLat);
                    const cLng = parseFloat(mapEl.dataset.courierLng);
                    const courierPos = (!isNaN(cLat) && !isNaN(cLng)) ? [cLat, cLng] : pointAlongRoute(coords, courierProgress);
                    if (courierMarker) {
                        courierMarker.setLatLng(courierPos);
                    } else {
                        courierMarker = L.marker(courierPos, { icon: makeCourierPin(), zIndexOffset: 250 }).addTo(map);
                    }
                }

                currentBounds = routeLayer.getBounds().pad(0.3);
                map.fitBounds(currentBounds);
            }

            // ۱) اگر مختصات مسیر از بک‌اند وردپرس (مثلاً API نشان) در data-route داده شده بود:
            if (mapEl.dataset.route) {
                try {
                    const customRoute = JSON.parse(mapEl.dataset.route);
                    if (Array.isArray(customRoute) && customRoute.length > 1) {
                        renderRoute(customRoute);
                        return;
                    }
                } catch (e) {}
            }

            // ۲) رسم فوری مسیر خیابانی پشتیبان و سپس جایگزینی با مسیر دقیق OSRM در صورت در دسترس بودن
            renderRoute(FALLBACK_STREET_ROUTE);

            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 3500);
            const osrmUrl = `https://router.project-osrm.org/route/v1/driving/${branchPos[1]},${branchPos[0]};${destPos[1]},${destPos[0]}?overview=full&geometries=geojson`;

            fetch(osrmUrl, { signal: controller.signal })
                .then((res) => (res.ok ? res.json() : Promise.reject()))
                .then((data) => {
                    const geom = data && data.routes && data.routes[0] && data.routes[0].geometry && data.routes[0].geometry.coordinates;
                    if (Array.isArray(geom) && geom.length > 1) {
                        renderRoute(geom.map(([lng, lat]) => [lat, lng]));
                    }
                })
                .catch(() => {})
                .finally(() => clearTimeout(timeoutId));

            $('#trackMapRecenter').on('click', () => map.fitBounds(currentBounds, { animate: true }));
            $(window).on('resize', () => map.invalidateSize());
        },

        /* ---------------- 08. Shared Star Rating Widget (UI Only) ---------------- */
        initRatingWidget() {
            const $widgets = $('[data-flow-rating]');
            if (!$widgets.length) return;

            $widgets.each(function () {
                const $box = $(this);
                const $stars = $box.find('.flow-star');
                const $input = $box.find('input[name="rating"]');
                const $extra = $box.find('.flow-rating__extra');
                let selected = parseInt($input.val(), 10) || 0;

                function paint(count, cls) {
                    $stars.each(function () {
                        const val = parseInt($(this).data('value'), 10);
                        $(this).toggleClass(cls, val <= count);
                    });
                }

                paint(selected, 'is-filled');

                $stars.on('mouseenter', function () {
                    paint(parseInt($(this).data('value'), 10), 'is-hover');
                });

                $box.find('.flow-stars').on('mouseleave', function () {
                    $stars.removeClass('is-hover');
                });

                $stars.on('click', function () {
                    selected = parseInt($(this).data('value'), 10);
                    $input.val(selected).trigger('change');
                    $stars.removeClass('is-hover').each(function () {
                        const val = parseInt($(this).data('value'), 10);
                        $(this).toggleClass('is-filled', val <= selected).attr('aria-checked', String(val === selected));
                    });
                    $extra.prop('hidden', false);
                });
            });
        },

        init() {
            this.initBranchPage();
            this.initMenuPage();
            this.initProductPage();
            this.initCartPage();
            this.initCheckoutPage();
            this.initAddressPage();
            this.initTrackingPage();
            this.initRatingWidget();
        }
    };

    window.OrderFlow = OrderFlow;
    $(function () {
        OrderFlow.init();
    });
})(window, jQuery);


