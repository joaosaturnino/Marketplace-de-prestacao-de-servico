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

export function partialLoadMessage(failures) {
  const labels = failures.map((failure) => failure.label).join(', ');
  const offline = failures.some((failure) => failure.error?.status === 0);
  return offline
    ? `Algumas informações (${labels}) não puderam ser atualizadas agora. Estamos com dificuldade para acessar o sistema; tente novamente em alguns instantes.`
    : `Alguns dados não foram atualizados: ${labels}.`;
}
