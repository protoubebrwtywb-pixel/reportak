const icons={
  plus:'M12 5v14M5 12h14',
  trash:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7m4-7v7',
  person:'M15.5 7.5a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M5 21v-1a6 6 0 0 1 6-6h2a6 6 0 0 1 6 6v1',
  help:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M9 9a3 3 0 1 1 5 2.2c-1 .7-2 1-2 2.8M12 17h.01',
  info:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M12 16v-5M12 7.5h.01',
  shield:'M12 2 3.5 5.5v6c0 5 3.5 8.5 8.5 10.5 5-2 8.5-5.5 8.5-10.5v-6ZM8.5 12l2.5 2.5 5-5',
  eye:'M2 12s3-7 10-7 10 7 10 7-3 7-10 7S2 12 2 12Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  shuffle:'M2 6h3c5 0 7 12 12 12h4m-3-3 3 3-3 3M2 18h3c1.9 0 3-1.5 4.2-3.3m5.4-7.3C15.5 6.5 16.2 6 18 6h3m-3-3 3 3-3 3',
  timer:'M20 14a8 8 0 1 1-16 0 8 8 0 1 1 16 0M10 2h4m-2 4V2m5.8 6.2L20 6m-8 8 3-3',
  arrow:'M21 12H4m7-7-7 7 7 7',right:'m9 6 6 6-6 6',left:'m15 6-6 6 6 6',close:'M6 6l12 12M18 6 6 18',
  expand:'M4 9V4h5M15 4h5v5M4 15v5h5m6 0h5v-5',
  file:'M14 2H5v20h14V7Zm0 0v6h5M9 12h6m-6 4h4',
  book:'M12 6Q7 3 2 5v14q5-2 10 1 5-3 10-1V5q-5-2-10 1v14',
  check:'M22 12A10 10 0 1 1 2 12a10 10 0 1 1 20 0M7 12l3 3 7-7',
  copy:'M8 8h13v13H8Zm-5 7V3h12',
  download:'M12 3v12m-5-5 5 5 5-5M3 16v5h18v-5',
  atom:'M12 12h.01 M4 4C8 0 24 16 20 20S0 8 4 4Zm16 0C24 8 8 24 4 20S16 0 20 4Z'
}
export function icon(name){return '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="'+icons[name]+'"/></svg>'}
export function iconsInit(){document.querySelectorAll('[data-i]').forEach(i=>i.innerHTML=icon(i.dataset.i))}
