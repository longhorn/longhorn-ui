export const engineImageSearch = {
  noun: 'engine images',
  name: { get: image => image.image, legacy: { field: 'image' } },
  qualifiers: [
    { key: 'status', name: 'Status', get: image => (image.incompatible ? 'incompatible' : image.state) },
  ],
}
