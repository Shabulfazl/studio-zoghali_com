jQuery(function ($) {
    'use strict';

    const TIMELINE_STEPS = [
        { key: 'placed', label: 'ثبت سفارش', icon: '#i-receipt' },
        { key: 'preparing', label: 'در حال آماده‌سازی', icon: '#i-flame' },
        { key: 'shipping', label: 'ارسال با پیک', icon: '#i-delivery' },
        { key: 'delivered', label: 'تحویل سفارش', icon: '#i-check' }
    ];

    // دیتای نمونه برای پیش‌نمایش HTML (در وردپرس از REST/AJAX ووکامرس پر می‌شود)
    const ordersData = {
        '33215': {
            code: '۳۳۲۱۵',
            date: '۱۴۰۵/۰۵/۲۲ - ۲۰:۴۵',
            status: 'delivered',
            statusLabel: 'تحویل شده',
            badgeClass: 'status-badge--success',
            stepIndex: 4,
            etaText: 'تحویل داده شده در ۲۱:۲۲',
            stepTimes: ['۲۰:۴۵', '۲۰:۵۲', '۲۱:۰۸', '۲۱:۲۲'],
            branch: 'شعبه اندرزگو',
            payment: 'پرداخت آنلاین (کیف پول)',
            address: 'تهران، فلکه دوم صادقیه، بلوار آیت‌الله کاشانی، ساختمان راز، طبقه ۴، واحد ۴۰۱',
            subtotal: '۱.۹۲۰.۰۰۰ تومان',
            deliveryFee: '۸۰.۰۰۰ تومان',
            total: '۲.۰۰۰.۰۰۰ تومان',
            items: [
                {
                    name: 'برگر ذغالی دوبل ویژه',
                    note: 'نان بریوش + پنیر چدار اضافه + سس دودی',
                    qty: '۲',
                    price: '۱.۱۶۰.۰۰۰ تومان',
                    img: 'assets/images/Burger-1.png'
                },
                {
                    name: 'پیتزا پپرونی کلاسیک',
                    note: 'خمیر ایتالیایی + سس سیر اضافه',
                    qty: '۱',
                    price: '۶۴۰.۰۰۰ تومان',
                    img: 'assets/images/Pizza-1.png'
                },
                {
                    name: 'دلستر کلاسیک',
                    note: 'خنک، بطری ۳۲۰ میلی‌لیتر',
                    qty: '۲',
                    price: '۱۲۰.۰۰۰ تومان',
                    img: 'assets/images/Delster-1.png'
                }
            ]
        },
        '33214': {
            code: '۳۳۲۱۴',
            date: '۱۴۰۵/۰۴/۲۲ - ۱۰:۴۵',
            status: 'cancelled',
            statusLabel: 'لغو شده',
            badgeClass: 'status-badge--danger',
            stepIndex: 0,
            etaText: 'لغو شده در ۱۰:۵۲',
            cancelReason: 'این سفارش به درخواست مشتری پیش از شروع پخت لغو شد و مبلغ به کیف پول بازگشت داده شد.',
            branch: 'شعبه صادقیه',
            payment: 'پرداخت آنلاین (عودت به کیف پول)',
            address: 'تهران، فلکه دوم صادقیه، بلوار آیت‌الله کاشانی، ساختمان راز، طبقه ۴، واحد ۴۰۱',
            subtotal: '۱.۹۲۰.۰۰۰ تومان',
            deliveryFee: '۸۰.۰۰۰ تومان',
            total: '۲.۰۰۰.۰۰۰ تومان',
            items: [
                {
                    name: 'چیزبرگر ذغالی کلاسیک',
                    note: 'پخت مدیوم ول + خیارشور اضافه',
                    qty: '۳',
                    price: '۱.۵۹۰.۰۰۰ تومان',
                    img: 'assets/images/Burger-2.png'
                },
                {
                    name: 'دلستر لیمویی',
                    note: 'خنک',
                    qty: '۳',
                    price: '۳۳۰.۰۰۰ تومان',
                    img: 'assets/images/Delster-2.png'
                }
            ]
        },
        '33213': {
            code: '۳۳۲۱۳',
            date: '۱۴۰۵/۰۱/۲۲ - ۱۴:۱۵',
            status: 'shipping',
            statusLabel: 'درحال ارسال',
            badgeClass: 'status-badge--warning',
            stepIndex: 2,
            etaText: 'زمان تقریبی تحویل: ۱۵ دقیقه دیگر',
            stepTimes: ['۱۴:۱۵', '۱۴:۲۱', '۱۴:۳۸', 'در انتظار تحویل'],
            branch: 'شعبه سعادت‌آباد',
            payment: 'پرداخت آنلاین (درگاه بانکی)',
            address: 'تهران، سعادت‌آباد، بلوار فرهنگ، پلاک ۲۸، واحد ۶',
            subtotal: '۱.۹۲۰.۰۰۰ تومان',
            deliveryFee: '۸۰.۰۰۰ تومان',
            total: '۲.۰۰۰.۰۰۰ تومان',
            items: [
                {
                    name: 'پیتزا استیک و قارچ ذغالی',
                    note: 'پنیر موزارلا اضافه',
                    qty: '۲',
                    price: '۱.۴۸۰.۰۰۰ تومان',
                    img: 'assets/images/Pizza-2.png'
                },
                {
                    name: 'برگر قارچ و پنیر',
                    note: 'بدون پیاز',
                    qty: '۱',
                    price: '۴۴۰.۰۰۰ تومان',
                    img: 'assets/images/Burger-3.png'
                }
            ]
        }
    };

    const modalEl = document.getElementById('orderDetailsModal');
    if (!modalEl) return;

    const modalInstance = bootstrap.Modal.getOrCreateInstance(modalEl);

    function renderTimeline(order) {
        const $container = $('#orderModalTimeline');
        $('#orderModalEta').text(order.etaText || '');

        if (order.status === 'cancelled') {
            $container.html(
                `<div class="order-timeline-cancelled" role="alert">
          <svg class="icon"><use href="#i-x-circle"/></svg>
          <span>${order.cancelReason || 'این سفارش لغو شده است.'}</span>
        </div>`
            );
            return;
        }

        const stepsHtml = TIMELINE_STEPS.map(function (step, index) {
            let stateClass = '';
            if (index < order.stepIndex) {
                stateClass = 'is-done';
            } else if (index === order.stepIndex) {
                stateClass = 'is-current';
            }

            const timeText = (order.stepTimes && order.stepTimes[index]) ? order.stepTimes[index] : '—';

            return `
        <li class="order-timeline__step ${stateClass}">
          <span class="order-timeline__icon">
            <svg class="icon"><use href="${step.icon}"/></svg>
          </span>
          <div>
            <div class="order-timeline__label">${step.label}</div>
            <div class="order-timeline__time">${timeText}</div>
          </div>
        </li>
      `;
        }).join('');

        $container.html(`<ol class="order-timeline">${stepsHtml}</ol>`);
    }

    function renderItems(items) {
        const html = items.map(function (item) {
            return `
        <li class="order-item">
          <img class="order-item__img" src="${item.img}" alt="${item.name}" width="56" height="56">
          <div class="order-item__info">
            <h4 class="order-item__name">${item.name}</h4>
            <p class="order-item__note">${item.note}</p>
          </div>
          <div class="order-item__meta">
            <span class="order-item__qty">${item.qty} عدد</span>
            <span class="order-item__price">${item.price}</span>
          </div>
        </li>
      `;
        }).join('');

        $('#orderModalItems').html(html);
    }

    function openOrderModal(orderId) {
        const order = ordersData[orderId] || ordersData['33215'];

        $('#orderModalCode').text('سفارش #' + order.code);
        $('#orderModalStatus')
            .attr('class', 'status-badge ' + order.badgeClass)
            .text(order.statusLabel);

        renderTimeline(order);
        renderItems(order.items);

        // پر کردن باکس مینی اطلاعات سفارش
        $('#miniOrderCode').text(order.code);
        $('#miniOrderDate').text(order.date);
        $('#miniOrderBranch').text(order.branch);
        $('#miniOrderPayment').text(order.payment);
        $('#miniOrderAddress').text(order.address);
        $('#miniOrderSubtotal').text(order.subtotal);
        $('#miniOrderDelivery').text(order.deliveryFee);
        $('#miniOrderTotal').text(order.total);

        modalInstance.show();
    }

    $(document).on('click', '.js-open-order', function () {
        const orderId = String($(this).data('order-id') || '33215');
        openOrderModal(orderId);
    });

    $('#orderPrintBtn').on('click', function () {
        window.print();
    });
});