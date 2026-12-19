(function ($) {
  'use strict';

  var $section = $('#menu');
  if (!$section.length) return;

  var $el = $section.find('.js-menu-swiper');
  var $wrapper = $el.find('.swiper-wrapper');
  var mobile = window.matchMedia('(max-width: 767.98px)');
  var filter = 'all';
  var swiper = null;

  // Keep original cards so filtering / re-grouping can rebuild the slider
  var cards = $wrapper.children().map(function () {
    return { category: $(this).data('category'), html: $(this).html() };
  }).get();

  // Mobile shows a 2-row grid: each slide holds 2 stacked cards. Desktop: 1 card per slide.
  function render() {
    var size = mobile.matches ? 2 : 1;
    var list = cards.filter(function (c) { return filter === 'all' || c.category === filter; });
    var html = '';

    for (var i = 0; i < list.length; i += size) {
      html += '<div class="swiper-slide">' +
        list.slice(i, i + size).map(function (c) { return c.html; }).join('') + '</div>';
    }

    if (swiper) swiper.destroy(true, true);
    $wrapper.html(html);

    swiper = new Swiper($el[0], {
      slidesPerView: 2,
      spaceBetween: 12,
      watchOverflow: true,
      navigation: { nextEl: '.js-menu-next', prevEl: '.js-menu-prev' },
      breakpoints: {
        768:  { slidesPerView: 3, spaceBetween: 16 },
        1200: { slidesPerView: 4, spaceBetween: 16 }
      }
    });
  }

  $section.on('click', '[data-filter]', function () {
    filter = $(this).data('filter');
    $section.find('[data-filter]').removeClass('is-active').attr('aria-selected', 'false');
    $(this).addClass('is-active').attr('aria-selected', 'true');
    this.scrollIntoView({ inline: 'center', block: 'nearest', behavior: 'smooth' });
    render();
  });

  // Rebuild only when crossing the mobile breakpoint
  mobile.addEventListener('change', render);

  render();
})(jQuery);
