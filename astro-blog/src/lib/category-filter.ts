// The archive and sidebar share one filter, including after navigation.
export function bindCategoryFilter(select: HTMLSelectElement, render: (category: string) => void) {
  function apply(category: string) {
    select.value = category;
    render(category);
  }

  select.addEventListener('change', () => {
    const url = new URL(window.location.href);
    if (select.value) url.searchParams.set('category', select.value);
    else url.searchParams.delete('category');
    window.history.replaceState(window.history.state, '', url);
    document.dispatchEvent(new CustomEvent('blog-category-change', { detail: select.value }));
  });

  document.addEventListener('blog-category-change', (event) => {
    apply((event as CustomEvent<string>).detail);
  });

  const initial = new URL(window.location.href).searchParams.get('category');
  if (initial && Array.from(select.options).some(option => option.value === initial)) {
    apply(initial);
  } else {
    select.value = '';
  }
}

export function categoryQuery(category: string) {
  return category ? `?category=${encodeURIComponent(category)}` : '';
}
