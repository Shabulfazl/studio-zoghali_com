(function (window, document) {
    'use strict';

    const ICONS = {
        default: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
        success: '<svg viewBox="0 0 24 24"><path d="m5 13 4 4L19 7"/></svg>',
        error: '<svg viewBox="0 0 24 24"><path d="m15 9-6 6M9 9l6 6"/></svg>',
        warning: '<svg viewBox="0 0 24 24"><path d="M12 9v4M12 17h.01M10.3 3.9 1.8 18.2A2 2 0 0 0 3.5 21h17a2 2 0 0 0 1.7-2.8L13.7 3.9a2 2 0 0 0-3.4 0Z"/></svg>',
        info: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
        danger: '<svg viewBox="0 0 24 24"><path d="M3 6h18M8 6V4a1 1 0 0 1 1-1h6a1 1 0 0 1 1 1v2M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/></svg>',
        primary: '<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/></svg>',
        close: '<svg viewBox="0 0 24 24"><path d="M18 6 6 18M6 6l12 12"/></svg>'
    };

    /* ---------------- 01. Toast Notification ---------------- */
    function getToastStack(position) {
        const isBottom = position === 'bottom';
        const id = isBottom ? 'szToastStackBottom' : 'szToastStackTop';
        let stack = document.getElementById(id);

        if (!stack) {
            stack = document.createElement('div');
            stack.id = id;
            stack.className = 'ui-toast-stack' + (isBottom ? ' ui-toast-stack--bottom' : '');
            stack.setAttribute('aria-live', 'polite');
            stack.setAttribute('aria-atomic', 'false');
            document.body.appendChild(stack);
        }

        return stack;
    }

    function dismissToast(el) {
        if (!el || el.dataset.closing === '1') return;
        el.dataset.closing = '1';
        el.classList.remove('is-visible');
        window.setTimeout(function () {
            if (el.parentNode) el.parentNode.removeChild(el);
        }, 240);
    }

    function toast(input, type) {
        const opts = typeof input === 'string'
            ? { message: input, type: type || 'default' }
            : Object.assign({ message: '', type: 'default', duration: 3200, position: 'top', dismissible: false }, input);

        if (!opts.message) return null;

        const tone = ICONS[opts.type] ? opts.type : 'default';
        const stack = getToastStack(opts.position);

        const el = document.createElement('div');
        el.className = 'ui-toast ui-toast--' + tone;
        el.setAttribute('role', tone === 'error' ? 'alert' : 'status');

        const iconWrap = document.createElement('span');
        iconWrap.className = 'ui-toast__icon';
        iconWrap.setAttribute('aria-hidden', 'true');
        iconWrap.innerHTML = ICONS[tone];

        const textEl = document.createElement('span');
        textEl.className = 'ui-toast__text';
        textEl.textContent = opts.message;

        el.appendChild(iconWrap);
        el.appendChild(textEl);

        if (opts.dismissible) {
            const closeBtn = document.createElement('button');
            closeBtn.type = 'button';
            closeBtn.className = 'ui-toast__close';
            closeBtn.setAttribute('aria-label', 'بستن پیام');
            closeBtn.innerHTML = ICONS.close;
            closeBtn.addEventListener('click', function () { dismissToast(el); });
            el.appendChild(closeBtn);
        }

        stack.appendChild(el);
        window.requestAnimationFrame(function () { el.classList.add('is-visible'); });

        const duration = typeof opts.duration === 'number' ? opts.duration : 3200;
        if (duration > 0) {
            window.setTimeout(function () { dismissToast(el); }, duration);
        }

        return { close: function () { dismissToast(el); } };
    }

    /* ---------------- 02. Custom Confirm Dialog (With Async Loading) ---------------- */
    let activeResolver = null;
    let activeOpts = null;
    let backdropEl = null;
    let isBusy = false;

    function setBusyState(busy) {
        isBusy = Boolean(busy);
        if (!backdropEl) return;

        const okBtn = backdropEl.querySelector('#szConfirmOk');
        const okText = backdropEl.querySelector('#szConfirmOkText');
        const cancelBtn = backdropEl.querySelector('#szConfirmCancel');

        backdropEl.classList.toggle('is-busy', isBusy);
        okBtn.classList.toggle('is-loading', isBusy);
        okBtn.disabled = isBusy;
        cancelBtn.disabled = isBusy;
        okBtn.setAttribute('aria-busy', String(isBusy));

        if (activeOpts) {
            okText.textContent = isBusy ? activeOpts.loadingText : activeOpts.confirmText;
        }
    }

    function handleConfirmClick() {
        if (isBusy || !activeResolver) return;

        if (!activeOpts || typeof activeOpts.onConfirm !== 'function') {
            closeConfirm(true);
            return;
        }

        setBusyState(true);

        Promise.resolve()
            .then(function () { return activeOpts.onConfirm(); })
            .then(function (res) {
                if (res === false) {
                    setBusyState(false);
                    return;
                }
                closeConfirm(true);
            })
            .catch(function () {
                setBusyState(false);
            });
    }

    function ensureConfirmDom() {
        if (backdropEl) return backdropEl;

        backdropEl = document.createElement('div');
        backdropEl.className = 'ui-confirm-backdrop';
        backdropEl.id = 'szConfirmDialog';
        backdropEl.setAttribute('aria-hidden', 'true');
        backdropEl.innerHTML =
            '<div class="ui-confirm" role="alertdialog" aria-modal="true" aria-labelledby="szConfirmTitle" aria-describedby="szConfirmMsg">' +
            '<div class="ui-confirm__body">' +
            '<span class="ui-confirm__icon" id="szConfirmIcon" aria-hidden="true"></span>' +
            '<h2 class="ui-confirm__title" id="szConfirmTitle"></h2>' +
            '<p class="ui-confirm__msg" id="szConfirmMsg"></p>' +
            '<div class="ui-confirm__actions">' +
            '<button type="button" class="ui-confirm__btn ui-confirm__btn--ok" id="szConfirmOk">' +
            '<span id="szConfirmOkText"></span>' +
            '<span class="ui-confirm__dots" aria-hidden="true"><i></i><i></i><i></i></span>' +
            '</button>' +
            '<button type="button" class="ui-confirm__btn ui-confirm__btn--cancel" id="szConfirmCancel"></button>' +
            '</div>' +
            '</div>' +
            '</div>';

        document.body.appendChild(backdropEl);

        backdropEl.addEventListener('click', function (e) {
            if (e.target === backdropEl && !isBusy) closeConfirm(false);
        });
        backdropEl.querySelector('#szConfirmOk').addEventListener('click', handleConfirmClick);
        backdropEl.querySelector('#szConfirmCancel').addEventListener('click', function () {
            if (!isBusy) closeConfirm(false);
        });
        document.addEventListener('keydown', function (e) {
            if (e.key === 'Escape' && activeResolver && !isBusy) closeConfirm(false);
        });

        return backdropEl;
    }

    function closeConfirm(result) {
        if (!backdropEl || !activeResolver) return;
        const resolve = activeResolver;
        activeResolver = null;
        setBusyState(false);
        activeOpts = null;
        backdropEl.classList.remove('is-open');
        backdropEl.setAttribute('aria-hidden', 'true');
        document.documentElement.classList.remove('ui-lock-scroll');
        resolve(Boolean(result));
    }

    function confirm(input) {
        const raw = typeof input === 'string' ? { message: input } : (input || {});
        if (activeResolver) closeConfirm(false);

        const tone = ['danger', 'primary', 'warning', 'success'].indexOf(raw.tone) !== -1 ? raw.tone : 'danger';
        activeOpts = {
            title: raw.title || 'تایید عملیات',
            message: raw.message || '',
            confirmText: raw.confirmText || 'تایید',
            cancelText: raw.cancelText || 'انصراف',
            loadingText: typeof raw.loadingText === 'string' ? raw.loadingText : 'در حال انجام',
            onConfirm: typeof raw.onConfirm === 'function' ? raw.onConfirm : null
        };

        const wrap = ensureConfirmDom();
        const box = wrap.querySelector('.ui-confirm');

        box.className = 'ui-confirm ui-confirm--' + tone;
        wrap.querySelector('#szConfirmIcon').innerHTML = ICONS[tone] || ICONS.primary;
        wrap.querySelector('#szConfirmTitle').textContent = activeOpts.title;
        wrap.querySelector('#szConfirmMsg').textContent = activeOpts.message;
        wrap.querySelector('#szConfirmOkText').textContent = activeOpts.confirmText;
        wrap.querySelector('#szConfirmCancel').textContent = activeOpts.cancelText;
        setBusyState(false);

        document.documentElement.classList.add('ui-lock-scroll');
        wrap.setAttribute('aria-hidden', 'false');
        window.requestAnimationFrame(function () {
            wrap.classList.add('is-open');
            wrap.querySelector('#szConfirmCancel').focus();
        });

        return new Promise(function (resolve) {
            activeResolver = resolve;
        });
    }

    window.SZUI = { toast: toast, confirm: confirm };
})(window, document);