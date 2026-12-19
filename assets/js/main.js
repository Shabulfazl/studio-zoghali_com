(function ($) {
  'use strict';

  // Generic slider: testimonials + blog (RTL, peek on mobile, 3 per view on desktop)
  $('.js-slider').each(function () {
    new Swiper(this, {
      slidesPerView: 1.15,
      spaceBetween: 16,
      watchOverflow: true,
      breakpoints: {
        768: { slidesPerView: 2 },
        992: { slidesPerView: 3, spaceBetween: 20 }
      }
    });
  });
})(jQuery);
