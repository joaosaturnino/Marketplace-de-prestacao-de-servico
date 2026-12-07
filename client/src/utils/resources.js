export async function loadResourceGroup(resources) {
  const results = await Promise.allSettled(resources.map((resource) => resource.request));
  const data = {};
  const failures = [];

  results.forEach((result, index) => {
    const resource = resources[index];
    if (result.status === 'fulfilled') data[resource.key] = result.value;
    else failures.push({ label: resource.label, error: result.reason });
  });

  return { data, failures };
}

export function hasResource(data, key) {
  return Object.prototype.hasOwnProperty.call(data, key);
}

export function buildPartialLoadMessage(failures) {
  const labels = failures.map((failure) => failure.label).join(', ');
  const offline = failures.some((failure) => failure.error?.status === 0);
  const detail = offline
    ? ' Estamos com dificuldade para acessar o sistema; tente novamente em alguns instantes.'
    : ' Os demais dados continuam disponíveis.';
  return `Algumas informações (${labels}) não puderam ser atualizadas agora.${detail}`;
}
