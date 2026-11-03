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
    ? `Não foi possível conectar à API para atualizar: ${labels}.`
    : `Alguns dados não foram atualizados: ${labels}.`;
}
