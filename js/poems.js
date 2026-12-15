async function read(name) {
  const response = await fetch("./data/" + name + ".json");
  if (!response.ok) throw new Error(name);
  return response.json();
}
export const initial = await read("initial").catch(() => null);
export const catalogue = Promise.all([
  read("poems"),
  read("collections"),
  read("authors"),
])
  .then(([poems, collections, authors]) => ({ poems, collections, authors }))
  .catch(() => null);
