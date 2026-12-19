jQuery(function ($) {
    'use strict';

    const $form = $('#profileForm');
    const $avatarInput = $('#avatarInput');
    const $avatarPreview = $('#avatarPreview');
    const $sidebarAvatar = $('#sidebarAvatar');
    const $avatarError = $('#avatarError');
    const $toast = $('#profileToast');
    const $toastText = $('#profileToastText');

    const initialState = {
        avatar: $avatarPreview.attr('src'),
        fullName: $('#fullName').val(),
        birthDate: $('#birthDate').val(),
        city: $('#city').val(),
        phone: $('#phone').val(),
        referral: $('#referral').val(),
        company: $('#company').val()
    };

    let toastTimer = null;
    function showToast(message) {
        $toastText.text(message);
        $toast.prop('hidden', false);
        clearTimeout(toastTimer);
        toastTimer = setTimeout(function () {
            $toast.prop('hidden', true);
        }, 3000);
    }

    // ۱. انتخاب و پیش‌نمایش تصویر پروفایل (فقط png و jpg)
    $avatarInput.on('change', function () {
        const file = this.files && this.files[0];
        $avatarError.prop('hidden', true).text('');
        if (!file) return;

        const validTypes = ['image/png', 'image/jpeg'];
        if (!validTypes.includes(file.type)) {
            $avatarError.text('فقط فرمت‌های png و jpg مجاز هستند.').prop('hidden', false);
            this.value = '';
            return;
        }

        if (file.size > 2 * 1024 * 1024) {
            $avatarError.text('حداکثر حجم مجاز تصویر ۲ مگابایت است.').prop('hidden', false);
            this.value = '';
            return;
        }

        const reader = new FileReader();
        reader.onload = function (e) {
            $avatarPreview.attr('src', e.target.result);
        };
        reader.readAsDataURL(file);
    });

    // ۲. انتخابگر ساده تاریخ تولد شمسی
    const $birthInput = $('#birthDate');
    const $picker = $('#jalaliPicker');
    const $jYear = $('#jYear');
    const $jMonth = $('#jMonth');
    const $jDay = $('#jDay');

    const persianMonths = [
        'فروردین', 'اردیبهشت', 'خرداد', 'تیر', 'مرداد', 'شهریور',
        'مهر', 'آبان', 'آذر', 'دی', 'بهمن', 'اسفند'
    ];

    for (let y = 1405; y >= 1320; y--) {
        $jYear.append(`<option value="${y}">${y}</option>`);
    }
    persianMonths.forEach(function (name, idx) {
        const val = String(idx + 1).padStart(2, '0');
        $jMonth.append(`<option value="${val}">${name}</option>`);
    });
    for (let d = 1; d <= 31; d++) {
        const val = String(d).padStart(2, '0');
        $jDay.append(`<option value="${val}">${val}</option>`);
    }
    $jYear.val('1375');

    $birthInput.on('click focus', function () {
        $picker.prop('hidden', false);
    });

    $('#applyJalaliDate').on('click', function () {
        const formatted = `${$jYear.val()}/${$jMonth.val()}/${$jDay.val()}`;
        $birthInput.val(formatted);
        $picker.prop('hidden', true);
    });

    $(document).on('click', function (e) {
        if (!$(e.target).closest('.profile-field--date').length) {
            $picker.prop('hidden', true);
        }
    });

    // ۳. مدال تغییر شماره همراه
    const phoneModalEl = document.getElementById('changePhoneModal');
    const phoneModal = phoneModalEl ? bootstrap.Modal.getOrCreateInstance(phoneModalEl) : null;

    $('#changePhoneForm').on('submit', function (e) {
        e.preventDefault();
        const newPhone = $.trim($('#newPhoneInput').val());
        if (!/^09\d{9}$/.test(newPhone)) {
            $('#newPhoneError').text('لطفاً شماره موبایل معتبر ۱۱ رقمی (با شروع 09) وارد کنید.').prop('hidden', false);
            return;
        }
        $('#newPhoneError').prop('hidden', true);
        $('#phone').val(newPhone);
        $('#sidebarPhone').text(newPhone);
        initialState.phone = newPhone;
        if (phoneModal) phoneModal.hide();
        showToast('شماره تلفن همراه با موفقیت به‌روزرسانی شد.');
    });

    // ۴. دکمه انصراف (بازگردانی به مقادیر اولیه)
    $('#cancelProfileBtn').on('click', function () {
        $avatarPreview.attr('src', initialState.avatar);
        $avatarInput.val('');
        $avatarError.prop('hidden', true);
        $('#fullName').val(initialState.fullName);
        $('#birthDate').val(initialState.birthDate);
        $('#city').val(initialState.city);
        $('#phone').val(initialState.phone);
        $('#referral').val(initialState.referral);
        $('#company').val(initialState.company);
        showToast('تغییرات لغو شد.');
    });

    // ۵. ثبت و ذخیره تغییرات
    $form.on('submit', function (e) {
        e.preventDefault();
        const fullName = $.trim($('#fullName').val());

        initialState.avatar = $avatarPreview.attr('src');
        initialState.fullName = fullName;
        initialState.birthDate = $('#birthDate').val();
        initialState.city = $('#city').val();
        initialState.phone = $('#phone').val();
        initialState.referral = $('#referral').val();
        initialState.company = $('#company').val();

        $sidebarAvatar.attr('src', initialState.avatar);
        if (fullName) {
            $('#sidebarName').text(fullName);
        }

        showToast('اطلاعات کاربری شما با موفقیت ذخیره شد.');
    });
});