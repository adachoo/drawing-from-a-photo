/** Carries a photo picked on the home page over to the editor, which opens it once. It never leaves this tab. */
let photo = null

export const handOver = (file) => {
  photo = file
}

export function takeOver() {
  const file = photo
  photo = null
  return file
}
