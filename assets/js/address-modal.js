jQuery(function ($) {
    'use strict';

    const modalEl = document.getElementById('addressModal');
    if (!modalEl) return;

    const modal = bootstrap.Modal.getOrCreateInstance(modalEl);
    const $list = $('#addressList');
    const $form = $('#addressForm');
    const $title = $('#addressModalTitleText');
    const $submitBtn = $('#addressSubmitBtn');
    const $submitText = $('#addressSubmitText').length ? $('#addressSubmitText') : $submitBtn;
    const $deleteBtn = $('#addressDeleteBtn');
    const $error = $('#addressFormError');
    const $pin = $('#addressPickerPin');
    const $stage = $('#addressPickerStage');
    const $toast = $('#addressToast');
    const $toastText = $('#addressToastText');

    const isMapVariant = $list.data('variant') === 'map';
    let editingCard = null;
    let toastTimer = null;
    let mapZoom = 1;

    const MAP_SVG = `
    <svg class="address-card__map-svg" viewBox="0 0 220 130" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect width="220" height="130" fill="#f5f6f8"/>
      <path d="M-10 30 L230 82 M-10 95 L230 35 M65 -10 L115 140 M155 -10 L125 140" stroke="#ffffff" stroke-width="9"/>
      <path d="M-10 30 L230 82 M-10 95 L230 35 M65 -10 L115 140 M155 -10 L125 140" stroke="#d9dde4" stroke-width="1.5" fill="none"/>
      <path d="M18 10 L82 48 L48 118 M120 12 L205 56 M88 76 L210 112" stroke="#e4e7ec" stroke-width="3" fill="none"/>
      <rect x="24" y="48" width="26" height="18" rx="3" fill="#e9ecf1"/>
      <rect x="135" y="18" width="32" height="20" rx="3" fill="#e9ecf1"/>
      <rect x="150" y="78" width="36" height="24" rx="3" fill="#e9ecf1"/>
    </svg>`;

    function esc(val) {
        return $('<div>').text(val || '').html();
    }

    function showToast(msg) {
        if (!$toast.length) return;
        $toastText.text(msg);
        $toast.prop('hidden', false);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () { $toast.prop('hidden', true); }, 2800);
    }

    function setPinPosition(xPct, yPct) {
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

    function syncTitleChips(val) {
        $('.addr-chip, .address-form__chip').each(function () {
            $(this).toggleClass('is-active', $(this).data('title') === val);
        });
    }

    function resetForm() {
        editingCard = null;
        $form[0].reset();
        $error.prop('hidden', true).text('');
        mapZoom = 1;
        $stage.css('transform', 'scale(1)');
        setPinPosition(50, 50);
        syncTitleChips('');
    }

    function buildCardHtml(data) {
        const mapPart = isMapVariant
            ? `<div class="address-card__map">${MAP_SVG}<span class="address-card__map-dot" style="left:${data.pinX}%;top:${data.pinY}%;"></span></div>`
            : '';

        const inner = `
      <div class="address-card__content">
        <div class="address-card__head">
          <h3 class="address-card__title"><svg class="icon"><use href="#i-pin"/></svg> <span>${esc(data.title)}</span></h3>
          <button type="button" class="address-card__edit js-address-edit"><svg class="icon"><use href="#i-edit"/></svg> ویرایش</button>
        </div>
        <p class="address-card__text">${esc(data.text)}</p>
      </div>`;

        return `
      <article class="address-card ${isMapVariant ? 'address-card--with-map' : ''}"
        data-id="${esc(data.id)}"
        data-province="${esc(data.province)}"
        data-city="${esc(data.city)}"
        data-title="${esc(data.title)}"
        data-text="${esc(data.text)}"
        data-plaque="${esc(data.plaque)}"
        data-floor="${esc(data.floor)}"
        data-unit="${esc(data.unit)}"
        data-postal="${esc(data.postal)}"
        data-receiver="${esc(data.receiver)}"
        data-phone="${esc(data.phone)}"
        data-pin-x="${esc(data.pinX)}"
        data-pin-y="${esc(data.pinY)}"
        data-lat="${esc(data.lat)}"
        data-lng="${esc(data.lng)}"
        data-current="${data.isCurrent ? '1' : '0'}">
        ${mapPart}${inner}
      </article>`;
    }

    // جابه‌جایی پین با کلیک روی نقشه (بدون تداخل با دکمه‌های کنترل)
    $('#addressPicker').on('click', function (e) {
        if ($(e.target).closest('.address-picker__controls').length) return;
        const rect = this.getBoundingClientRect();
        const xPct = ((e.clientX - rect.left) / rect.width) * 100;
        const yPct = ((e.clientY - rect.top) / rect.height) * 100;
        setPinPosition(xPct, yPct);
    });

    // دکمه‌های زوم نقشه
    $(document).on('click', '.js-map-zoom-in', function () { applyZoom(0.25); });
    $(document).on('click', '.js-map-zoom-out', function () { applyZoom(-0.25); });

    // دریافت موقعیت فعلی کاربر
    $(document).on('click', '.js-addr-locate', function () {
        const $btns = $('.js-addr-locate');
        if (!navigator.geolocation) {
            showToast('مرورگر شما از موقعیت‌یابی پشتیبانی نمی‌کند.');
            return;
        }
        $btns.addClass('is-loading');
        navigator.geolocation.getCurrentPosition(
            function (pos) {
                $btns.removeClass('is-loading');
                $('#addrLat').val(pos.coords.latitude.toFixed(6));
                $('#addrLng').val(pos.coords.longitude.toFixed(6));
                setPinPosition(50, 50);
                showToast('موقعیت فعلی شما ثبت شد.');
            },
            function () {
                $btns.removeClass('is-loading');
                showToast('دسترسی به موقعیت مکانی داده نشد.');
            },
            { enableHighAccuracy: true, timeout: 8000 }
        );
    });

    // چیپ‌های عنوان سریع
    $(document).on('click', '.addr-chip, .address-form__chip', function () {
        const val = $(this).data('title');
        $('#addrTitleInput').val(val);
        syncTitleChips(val);
    });

    // باز کردن مدال در حالت افزودن
    $(document).on('click', '.js-address-add', function () {
        resetForm();
        $title.text('افزودن آدرس جدید');
        $submitText.text('ثبت آدرس');
        $deleteBtn.prop('hidden', true);
        modal.show();
    });

    // باز کردن مدال در حالت ویرایش
    $(document).on('click', '.js-address-edit', function (e) {
        e.preventDefault();
        resetForm();
        editingCard = $(this).closest('.address-card');

        const title = editingCard.attr('data-title') || $.trim(editingCard.find('.address-card__title').text());
        const text = editingCard.attr('data-text') || $.trim(editingCard.find('.address-card__text').text());

        $('#addrProvinceInput').val(editingCard.attr('data-province') || 'تهران');
        $('#addrCityInput').val(editingCard.attr('data-city') || 'تهران');
        $('#addrTitleInput').val(title);
        $('#addrTextInput').val(text);
        $('#addrPlaqueInput').val(editingCard.attr('data-plaque') || '');
        $('#addrFloorInput').val(editingCard.attr('data-floor') || '');
        $('#addrUnitInput').val(editingCard.attr('data-unit') || '');
        $('#addrPostalInput').val(editingCard.attr('data-postal') || '');
        $('#addrReceiverInput').val(editingCard.attr('data-receiver') || '');
        $('#addrPhoneInput').val(editingCard.attr('data-phone') || '');
        $('#addrLat').val(editingCard.attr('data-lat') || '');
        $('#addrLng').val(editingCard.attr('data-lng') || '');
        $('#addrCurrentInput').prop('checked', editingCard.attr('data-current') === '1');
        setPinPosition(editingCard.attr('data-pin-x') || 50, editingCard.attr('data-pin-y') || 50);
        syncTitleChips(title);

        $title.text('ویرایش آدرس');
        $submitText.text('ذخیره تغییرات');
        $deleteBtn.prop('hidden', false);
        modal.show();
    });

    // ثبت یا ویرایش آدرس
    $form.on('submit', function (e) {
        e.preventDefault();
        const title = $.trim($('#addrTitleInput').val());
        const text = $.trim($('#addrTextInput').val());

        if (!title || !text) {
            $error.text('لطفاً عنوان و آدرس کامل را وارد کنید.').prop('hidden', false);
            return;
        }

        const data = {
            id: editingCard ? editingCard.attr('data-id') : 'addr-' + Date.now(),
            province: $('#addrProvinceInput').val() || 'تهران',
            city: $('#addrCityInput').val() || 'تهران',
            title: title,
            text: text,
            plaque: $.trim($('#addrPlaqueInput').val()),
            floor: $.trim($('#addrFloorInput').val()),
            unit: $.trim($('#addrUnitInput').val()),
            postal: $.trim($('#addrPostalInput').val()),
            receiver: $.trim($('#addrReceiverInput').val()),
            phone: $.trim($('#addrPhoneInput').val()),
            pinX: $('#addrPinX').val() || '50',
            pinY: $('#addrPinY').val() || '50',
            lat: $('#addrLat').val() || '',
            lng: $('#addrLng').val() || '',
            isCurrent: $('#addrCurrentInput').is(':checked')
        };

        if (data.isCurrent) {
            $list.find('.address-card').attr('data-current', '0');
        }

        const $newCard = $(buildCardHtml(data));
        if (editingCard) {
            editingCard.replaceWith($newCard);
            showToast('آدرس با موفقیت ویرایش شد.');
        } else {
            $list.append($newCard);
            showToast('آدرس جدید با موفقیت ثبت شد.');
        }

        modal.hide();
    });

    // حذف آدرس
    $deleteBtn.on('click', function () {
        if (!editingCard) return;
        editingCard.remove();
        editingCard = null;
        modal.hide();
        showToast('آدرس مورد نظر حذف شد.');
    });
});