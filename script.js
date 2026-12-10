const siteHeader = document.querySelector('.site-header');

function updateHeaderHeight() {
  const height = siteHeader.getBoundingClientRect().height;
  document.documentElement.style.setProperty('--header-height', `${Math.ceil(height)}px`);
}

updateHeaderHeight();
new ResizeObserver(updateHeaderHeight).observe(siteHeader);
