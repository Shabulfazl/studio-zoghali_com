(function () {
  const form = document.getElementById('walletForm');
  if (!form) return;
  const input = document.getElementById('walletAmount');
  const submit = document.getElementById('walletSubmit');
  const art = document.getElementById('walletArt');
  const hint = document.getElementById('walletHint');
  const tabs = document.querySelectorAll('.wallet-tab');
  const chips = document.querySelectorAll('.wallet-chip');

  const modes = {
    charge: { button: 'شارژ کیف پول', hint: 'مبلغ مورد نظر برای افزایش را وارد کنید', image: 'assets/images/wallet-charge.png' },
    withdraw: { button: 'برداشت از کیف پول', hint: 'مبلغ مورد نظر برای برداشت را وارد کنید', image: 'assets/images/wallet-withdraw.png' }
  };

  // ارقام فارسی و عربی را به انگلیسی تبدیل و بقیه کاراکترها را حذف می‌کند
  const toNumber = (text) => Number(text
    .replace(/[۰-۹]/g, (d) => '۰۱۲۳۴۵۶۷۸۹'.indexOf(d))
    .replace(/[٠-٩]/g, (d) => '٠١٢٣٤٥٦٧٨٩'.indexOf(d))
    .replace(/\D/g, ''));
  const format = (n) => n ? n.toLocaleString('fa-IR').replace(/٬/g, '.') : '';

  const select = (items, active) => items.forEach((item) => {
    item.classList.toggle('is-active', item === active);
    item.setAttribute('aria-pressed', String(item === active));
  });

  tabs.forEach((tab) => tab.addEventListener('click', () => {
    const mode = modes[tab.dataset.mode];
    select(tabs, tab);
    submit.textContent = mode.button;
    hint.textContent = mode.hint;
    art.src = mode.image;
  }));

  chips.forEach((chip) => chip.addEventListener('click', () => {
    select(chips, chip);
    input.value = format(Number(chip.dataset.amount));
  }));

  input.addEventListener('input', () => {
    const value = toNumber(input.value);
    input.value = format(value);
    select(chips, [...chips].find((c) => Number(c.dataset.amount) === value));
  });

  // اتصال به درگاه/وردپرس بعداً اینجا انجام می‌شود
  form.addEventListener('submit', (e) => e.preventDefault());
})();
