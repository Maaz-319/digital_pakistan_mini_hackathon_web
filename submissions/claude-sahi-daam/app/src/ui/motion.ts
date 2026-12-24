// The larger animation features load after the first screen. Until then things simply appear, and never stay invisible.
let ready = false
export const features = () =>
  import('./motion-features.ts').then((x) => {
    ready = true
    return x.default
  })
/** Where an entrance starts from, or no entrance at all while the features are still on their way. */
export const enter = <T extends object>(from: T): T | false => (ready ? from : false)
