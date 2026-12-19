jQuery(function ($) {
    'use strict';

    // ۱. راه‌اندازی نقشه تماس با ما (مختصات در وردپرس از data-* خوانده می‌شود)
    const mapEl = document.getElementById('contactMap');
    if (mapEl && typeof L !== 'undefined') {
        const lat = parseFloat(mapEl.dataset.lat) || 35.7022;
        const lng = parseFloat(mapEl.dataset.lng) || 51.3125;

        const map = L.map(mapEl, {
            center: [lat, lng],
            zoom: 14,
            zoomControl: false,
            scrollWheelZoom: false
        });

        L.tileLayer('https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png', {
            maxZoom: 19,
            attribution: '&copy; OpenStreetMap'
        }).addTo(map);

        const pinIcon = L.divIcon({
            className: 'sz-leaflet-icon',
            html: `<div class="contact-map__pin"><svg viewBox="0 0 40 48" fill="none" xmlns="http://www.w3.org/2000/svg"><path d="M20 2C10.06 2 2 10.06 2 20c0 12.6 15.6 24.4 17.1 25.5a1.5 1.5 0 0 0 1.8 0C22.4 44.4 38 32.6 38 20 38 10.06 29.94 2 20 2Z" fill="#d4141c"/><circle cx="20" cy="19" r="7" fill="#ffffff"/></svg></div>`,
            iconSize: [40, 48],
            iconAnchor: [20, 46]
        });

        L.marker([lat, lng], { icon: pinIcon }).addTo(map);
        $(window).on('resize', () => map.invalidateSize());
    }

    // ۲. اعتبارسنجی فرم تماس (نمایش حالت خطای فیلد ایمیل و فیلدهای الزامی)
    const $form = $('#contactForm');
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    function validateField($field) {
        const $input = $field.find('input, textarea');
        const val = $.trim($input.val());
        const type = $input.attr('type');
        let valid = val.length > 0;
        if (type === 'email') valid = emailRegex.test(val);
        $field.toggleClass('is-invalid', !valid);
        return valid;
    }

    $form.on('input blur', 'input, textarea', function () {
        const $field = $(this).closest('.contact-field');
        if ($field.hasClass('is-invalid') || $(this).attr('type') === 'email') {
            validateField($field);
        }
    });

    $form.on('submit', function (e) {
        let allValid = true;
        $form.find('.contact-field').each(function () {
            if (!validateField($(this))) allValid = false;
        });
        if (!allValid) e.preventDefault();
    });
});