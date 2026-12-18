const paths={
  escenas:'M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2M2 9h20M8 9v11M16 9v11',
  guion:'M14 2H6a2 2 0 00-2 2v16a2 2 0 002 2h12a2 2 0 002-2V8l-6-6v6h6M8 13h8M8 17h6',
  personajes:'M15 21v-2a5 5 0 00-5-5H7a5 5 0 00-5 5v2M8.5 3a4 4 0 100 8 4 4 0 000-8M16 4a4 4 0 010 7M18 14q4 .8 4 5v2',
  audio:'M2 10v4M6 6v12M10 2v20M14 7v10M18 4v16M22 10v4',
  historial:'M3 11a9 9 0 119 10q-5 0-8-4M3 5v6h6M12 7v5l3 2',
  carpeta:'M2 7V5a2 2 0 012-2h5l3 3h8a2 2 0 012 2v10a2 2 0 01-2 2H4a2 2 0 01-2-2z',
  izq:'M15 6l-6 6 6 6',der:'M9 6l6 6-6 6',abajo:'M6 9l6 6 6-6',
  ayuda:'M22 12a10 10 0 11-20 0 10 10 0 1120 0M9 9a3 3 0 116 0c0 2-3 2.5-3 5M12 17h.01',
  check:'M5 12l4 4L19 6',
  nube:'M7 18H6a4.5 4.5 0 01-.5-9 7 7 0 0113.2-.3A5 5 0 0119 18h-1M9 15l2.5 2.5L16 13',
  exportar:'M12 15V3m-5 5 5-5 5 5M4 14v5a2 2 0 002 2h12a2 2 0 002-2v-5',
  descarga:'M12 3v12m-5-5 5 5 5-5M4 15v4a2 2 0 002 2h12a2 2 0 002-2v-4',
  credito:'M3 8l4-5h10l4 5-9 13zM3 8h18M9 8l3 13 3-13-3-5z',
  mas:'M12 5v14M5 12h14',cerrar:'M6 6l12 12M18 6L6 18',
  previo:'M5 5v14M19 5L8 12l11 7Z',siguiente:'M19 5v14M5 5l11 7-11 7Z',
  play:'M6 4v16l14-8z',pausa:'M6 5h4v14H6zM14 5h4v14h-4Z',
  sonido:'M11 4L5 9H2v6h3l6 5zM15 9a4 4 0 010 6M18 5a9 9 0 010 14',
  silencio:'M11 4L5 9H2v6h3l6 5zM16 9l6 6m-6 0 6-6',
  ampliar:'M3 9V3h6M15 3h6v6M21 15v6h-6M9 21H3v-6',
  micro:'M9 5a3 3 0 016 0v7a3 3 0 01-6 0zM5 10v2a7 7 0 0014 0v-2M12 19v3M9 22h6',
  imagen:'M5 3h14a2 2 0 012 2v14a2 2 0 01-2 2H5a2 2 0 01-2-2V5a2 2 0 012-2M3 17l5-5 4 4 5-6 4 5M8 7a1 1 0 100 2 1 1 0 000-2',
  magia:'M10 3Q9 11 2 12Q9 13 10 21Q11 13 18 12Q11 11 10 3ZM19 2v6M16 5h6M19 17v4M17 19h4',
  editar:'M4 16L16 4a2.8 2.8 0 014 4L8 20l-5 1zM14 6l4 4',
  puntos:'M5 12a.8.8 0 11-1.6 0 .8.8 0 011.6 0M13 12a.8.8 0 11-1.6 0 .8.8 0 011.6 0M21 12a.8.8 0 11-1.6 0 .8.8 0 011.6 0',
  reloj:'M22 12a10 10 0 11-20 0 10 10 0 1120 0M12 6v6l4 2',
  copiar:'M9 8h10a2 2 0 012 2v10a2 2 0 01-2 2H9a2 2 0 01-2-2V10a2 2 0 012-2M16 5V4a2 2 0 00-2-2H5a2 2 0 00-2 2v11a2 2 0 002 2',
  borrar:'M3 6h18M9 6V3h6v3M5 6l1 15h12l1-15M10 10v7M14 10v7',
  video:'M4 5h11v14H4a2 2 0 01-2-2V7a2 2 0 012-2M15 10l7-4v12l-7-4',
  pantalla:'M4 4h16a2 2 0 012 2v12a2 2 0 01-2 2H4a2 2 0 01-2-2V6a2 2 0 012-2M6 8h3M6 8v3M18 16h-3M18 16v-3',
  girar:'M3 11a9 9 0 0116-5l2 3M21 4v5h-5M21 13a9 9 0 01-16 5l-2-3M3 20v-5h5'
}
export function icon(k,s=20){
 const fill=['play','pausa','previo','siguiente'].includes(k)
 return '<svg width="'+s+'" height="'+s+'" aria-hidden="true" viewBox="0 0 24 24" stroke="currentColor" stroke-width="'+(fill?1.3:1.8)+'" stroke-linecap="round" stroke-linejoin="round" fill="'+(fill?'currentColor':'none')+'"><path d="'+paths[k]+'"/></svg>'
}
