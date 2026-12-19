jQuery(function ($) {
    'use strict';

    // ۱. اسلایدر دسته‌بندی‌های سوالات متداول با نقاط صفحه‌بندی
    if (typeof Swiper !== 'undefined' && document.getElementById('faqCatSwiper')) {
        new Swiper('#faqCatSwiper', {
            slidesPerView: 2.2,
            spaceBetween: 10,
            grabCursor: true,
            pagination: { el: '#faqCatDots', clickable: true },
            breakpoints: {
                576: { slidesPerView: 3, spaceBetween: 12 },
                768: { slidesPerView: 4, spaceBetween: 14 },
                992: { slidesPerView: 5, spaceBetween: 16 }
            }
        });
    }

    // ۲. تعویض پنل سوالات بر اساس دسته‌بندی انتخاب‌شده
    $(document).on('click', '.faq-cat-btn', function () {
        const $btn = $(this);
        const target = $btn.data('faq-target');

        $('.faq-cat-btn').removeClass('is-active').attr('aria-selected', 'false');
        $btn.addClass('is-active').attr('aria-selected', 'true');

        $('.faq-panel').removeClass('is-active');
        $(target).addClass('is-active');
    });
});