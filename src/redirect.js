const routes = {
  '#portfolio':'projetos/', '#trabalho':'projetos/', '#solucoes':'servicos/',
  '#servicos':'servicos/', '#performance':'servicos/performance-engineering/',
  '#processo':'sobre/', '#metodo':'sobre/', '#contacto':'contactos/'
};
if (Object.hasOwn(routes, location.hash)) location.replace('/pt/' + routes[location.hash]);
else {
  try {
    location.replace(localStorage.getItem('rll-language') === 'en' ? '/en/' : '/pt/');
  } catch {
    location.replace('/pt/');
  }
}
