(function ($) {
  'use strict';

  // Back to top
  var $top = $('.back-to-top');
  $(window).on('scroll', function () { $top.toggleClass('is-visible', $(this).scrollTop() > 400); });
  $top.on('click', function () { $('html, body').animate({ scrollTop: 0 }, 400); });

  // TOC scroll-spy
  var $links = $('.toc__list a');
  if ($links.length && 'IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (!e.isIntersecting) return;
        $links.parent().removeClass('is-active');
        $links.filter('[href="#' + e.target.id + '"]').parent().addClass('is-active');
      });
    }, { rootMargin: '0px 0px -70% 0px' });
    $('.article h2[id]').each(function () { io.observe(this); });
  }

  // Copy link
  $('.js-copy-link').on('click', function (e) {
    e.preventDefault();
    if (navigator.clipboard) navigator.clipboard.writeText(location.href);
  });

  // Comment form: simple client-side email check (demo; replace with WP validation)
  $('.js-comment-form').on('submit', function (e) {
    var $email = $(this).find('[type="email"]');
    var ok = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test($email.val());
    $email.closest('.form-field').toggleClass('is-invalid', !ok);
    if (!ok) e.preventDefault();
  });
})(jQuery);
